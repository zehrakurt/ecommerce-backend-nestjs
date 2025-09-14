import { Injectable, UnauthorizedException, ConflictException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(body: RegisterDto) {
    const { firstName, lastName, username, email, password } = body;

    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      throw new BadRequestException('Email is already in use');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await this.prisma.user.create({
      data: {
        firstName,
        lastName,
        fullName: `${firstName} ${lastName}`,
        username,
        email,
        password: hashedPassword,
      },
    });

    return { message: 'User registered successfully', user };
  }

  
  async login(body: any) {
    const { email, password } = body;

    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new BadRequestException('Invalid credentials');
    }

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) {
      throw new BadRequestException('Invalid credentials');
    }

    const token = this.jwtService.sign({ userId: user.id });
    return { token };
  }

  
  async logout(user: any) {
   
    return { message: 'User logged out successfully' };
  }


  async logoutAll(user: any) {
   
    return { message: 'All sessions have been logged out successfully' };
  }

  async validateGoogleUser(googleUser: any) {
    const { googleId, email, firstName, lastName } = googleUser;
    
    // Check if user already exists with Google ID
    let user = await this.prisma.user.findUnique({
      where: { googleId },
    });

    if (user) {
      // Update user's online status
      await this.prisma.user.update({
        where: { id: user.id },
        data: { isOnline: true, lastSeenAt: new Date() },
      });
      return user;
    }

    // Check if user exists with email
    user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (user) {
      // Link Google account to existing user
      await this.prisma.user.update({
        where: { id: user.id },
        data: { 
          googleId,
          isOnline: true,
          lastSeenAt: new Date(),
        },
      });
      return user;
    }

    // Create new user with Google account
    user = await this.prisma.user.create({
      data: {
        googleId,
        email,
        firstName,
        lastName,
        isOnline: true,
        lastSeenAt: new Date(),
      },
    });

    return user;
  }

  async updateUserOnlineStatus(userId: string, isOnline: boolean) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        isOnline,
        lastSeenAt: new Date(),
      },
    });
  }
}
