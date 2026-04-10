import jwt from 'jsonwebtoken';
import { config } from '../config/config';

export interface AccessTokenPayload {
  sub: string;
  role: string;
}

export const createAccessToken = (payload: AccessTokenPayload): string => {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '15m' });
};

export const createRefreshToken = (payload: AccessTokenPayload): string => {
  return jwt.sign(payload, config.jwtRefreshSecret, { expiresIn: '7d' });
};

export const verifyRefreshToken = (token: string): AccessTokenPayload => {
  return jwt.verify(token, config.jwtRefreshSecret) as AccessTokenPayload;
};
