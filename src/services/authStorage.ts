import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAuthRepository } from './auth';
export const authRepository = createAuthRepository(AsyncStorage);
