import React, { useState } from 'react';
import { View } from 'react-native';
import { Text } from 'react-native-paper';
import { useShop } from '../../state/ShopProvider';
import { ConfirmDialog, ErrorMessage, Field, IconBadge, Info, Screen, StockMateButton } from '../../components/stockmate/ui';
import { Tile, useMarket } from '../../components/stockmate/bento';
import { addUser, changePassword, removeUser, validateCredentials } from '../../services/users';
import { hashPassword, makeUser } from '../../services/auth';
import { dateTime } from '../../services/calculations';
import { useColors } from '../../theme/ThemeProvider';

/**
 * Manage on-device logins: add or remove users, change your password, lock now.
 * All changes go through transact, so they are validated and atomic like any
 * other shop write.
 */
export default function UsersSettings() {
  const { db, user, transact, lockShop, notify } = useShop();
  const colors = useColors();
  const market = useMarket();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [pwError, setPwError] = useState('');

  async function add() {
    const invalid = validateCredentials(username, password);
    if (invalid) { setError(invalid); return; }
    setBusy(true); setError('');
    try {
      const account = await makeUser(username, password);
      await transact(db => ({ db: addUser(db, account), result: null }));
      setUsername(''); setPassword('');
      notify(`${account.username} can now unlock this shop.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not add that login.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!removing) return;
    setBusy(true);
    try {
      await transact(db => ({ db: removeUser(db, removing), result: null }));
      setRemoving(null);
      notify('Login removed.');
    } catch (e) { notify(e instanceof Error ? e.message : 'Could not remove that login.'); }
    finally { setBusy(false); }
  }
  async function changeMine() {
    if (!user) return;
    const invalid = validateCredentials(user.username, next);
    if (invalid) { setPwError(invalid); return; }
    setBusy(true); setPwError('');
    try {
      const mine = db.users.find(u => u.id === user.id);
      if (!mine || (await hashPassword(mine.salt, current)) !== mine.passHash) { setPwError('Your current password is wrong.'); return; }
      const account = await makeUser(user.username, next);
      await transact(db => ({ db: changePassword(db, user.id, account.salt, account.passHash), result: null }));
      setCurrent(''); setNext('');
      notify('Password changed.');
    } catch (e) { setPwError(e instanceof Error ? e.message : 'Could not change the password.'); }
    finally { setBusy(false); }
  }

  return <Screen title="Users & login" back>
    {db.users.length === 0 && <Info>No logins yet — the shop opens without one. Add a login to lock StockMate whenever the app opens.</Info>}

    {user && <Tile style={{ gap: 12 }}>
      <View style={market.row}>
        <IconBadge name="user-round" size={38} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}><Text style={[market.label, market.number]}>Logged in as {user.username}</Text><Text style={market.small}>The shop locks again when the app closes.</Text></View>
      </View>
      <StockMateButton mode="outlined" icon="log-out" onPress={lockShop}>Lock now</StockMateButton>
    </Tile>}

    <Tile style={{ gap: 12 }}>
      <View style={market.row}><IconBadge name="users" size={38} /><Text style={[market.label, market.number, { flex: 1 }]}>Logins on this shop</Text></View>
      {db.users.map(u => <View key={u.id} style={market.row}>
        <View style={{ flex: 1, minWidth: 0 }}><Text style={[market.label, market.number]}>{u.username}{user?.id === u.id ? ' · you' : ''}</Text><Text style={market.small}>Added {dateTime(u.createdAt)}</Text></View>
        {user?.id !== u.id && <StockMateButton mode="text" onPress={() => setRemoving(u.id)}>Remove</StockMateButton>}
      </View>)}
      {db.users.length === 0 && <Text style={market.small}>No logins yet.</Text>}
    </Tile>

    <Tile style={{ gap: 14 }}>
      <Text style={[market.label, market.number]}>Add a login</Text>
      <Field label="Username" value={username} onChangeText={v => { setUsername(v); setError(''); }} placeholder="e.g. Ngum" />
      <Field label="Password" secret value={password} onChangeText={v => { setPassword(v); setError(''); }} placeholder="At least 4 characters" />
      <ErrorMessage message={error} />
      <StockMateButton icon="plus" onPress={() => void add()} loading={busy} disabled={!username.trim() || !password}>Add login</StockMateButton>
    </Tile>

    {user && <Tile style={{ gap: 14 }}>
      <Text style={[market.label, market.number]}>Change my password</Text>
      <Field label="Current password" secret value={current} onChangeText={v => { setCurrent(v); setPwError(''); }} />
      <Field label="New password" secret value={next} onChangeText={v => { setNext(v); setPwError(''); }} placeholder="At least 4 characters" />
      <ErrorMessage message={pwError} />
      <StockMateButton icon="key-round" onPress={() => void changeMine()} loading={busy} disabled={!current || !next}>Change password</StockMateButton>
    </Tile>}

    <Text style={[market.small, { textAlign: 'center', color: colors.muted }]}>There is no password recovery. Resetting the shop (Shop data) is the only way back in without one.</Text>

    <ConfirmDialog visible={removing !== null} title="Remove this login?" onCancel={() => setRemoving(null)} onConfirm={() => void remove()} busy={busy} confirmLabel="Remove login">
      <Text variant="bodyLarge"><Text style={{ fontWeight: '700' }}>{db.users.find(u => u.id === removing)?.username}</Text> will no longer be able to unlock this shop.</Text>
    </ConfirmDialog>
  </Screen>;
}
