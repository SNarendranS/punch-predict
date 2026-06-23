import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { RefreshToken } from '../models/RefreshToken';
import { Preference } from '../models/Preference';
import { config } from '../config/env';
import { AppError } from '../middlewares/errorHandler';
import { JwtPayload } from '../types';

export class AuthService {
  async register(name: string, email: string, password: string) {
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new AppError('Email already registered', 400);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email: email.toLowerCase(), password: hashedPassword });

    // Create default preferences
    await Preference.create({ userId: user._id });

    const tokens = await this.generateTokens(user._id.toString(), user.email);
    return { user: { id: user._id, name: user.name, email: user.email }, ...tokens };
  }

  async login(email: string, password: string) {
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const tokens = await this.generateTokens(user._id.toString(), user.email);
    return { user: { id: user._id, name: user.name, email: user.email }, ...tokens };
  }

  async logout(refreshToken: string) {
    await RefreshToken.deleteOne({ token: refreshToken });
  }

  async refresh(refreshToken: string) {
    const storedToken = await RefreshToken.findOne({ token: refreshToken });
    if (!storedToken) {
      throw new AppError('Invalid refresh token', 401);
    }

    if (storedToken.expiresAt < new Date()) {
      await RefreshToken.deleteOne({ token: refreshToken });
      throw new AppError('Refresh token expired', 401);
    }

    try {
      const decoded = jwt.verify(refreshToken, config.jwtRefreshSecret) as JwtPayload;
      const user = await User.findById(decoded.userId);
      if (!user) {
        throw new AppError('User not found', 404);
      }

      const tokens = await this.generateTokens(user._id.toString(), user.email);
      await RefreshToken.deleteOne({ token: refreshToken });
      return { user: { id: user._id, name: user.name, email: user.email }, ...tokens };
    } catch {
      throw new AppError('Invalid refresh token', 401);
    }
  }

  private async generateTokens(userId: string, email: string) {
    const accessToken = jwt.sign({ userId, email } as JwtPayload, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as any,
    });

    const refreshToken = jwt.sign({ userId, email } as JwtPayload, config.jwtRefreshSecret, {
      expiresIn: config.jwtRefreshExpiresIn as any,
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await RefreshToken.create({ userId, token: refreshToken, expiresAt });

    return { accessToken, refreshToken };
  }
}

export const authService = new AuthService();