import crypto from 'crypto';

import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil, ERROR_MESSAGES } from '@/lib/response';
import { requireHelper, requireAdmin } from '@/lib/auth';
import { createAuditLog, AuditAction } from '@/lib/audit';

function hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
}

export async function GET(request: NextRequest) {
    try {
        await requireHelper(request);

        const { searchParams } = new URL(request.url);
        const name = searchParams.get('name');
        const role = searchParams.get('role');
        const grade = searchParams.get('grade');
        const major = searchParams.get('major');
        const isBlackCard = searchParams.get('isBlackCard');
        const studentId = searchParams.get('studentId');

        const where: any = {};

        if (name) {
            where.name = { contains: name };
        }

        if (role && (role === 'USER' || role === 'HELPER' || role === 'ADMIN')) {
            where.role = role;
        }

        if (grade) {
            const gradeNum = parseInt(grade, 10);
            if (!isNaN(gradeNum)) {
                where.grade = gradeNum;
            }
        }

        if (major) {
            where.major = { contains: major };
        }

        if (isBlackCard !== null && isBlackCard !== undefined) {
            where.isBlackCard = isBlackCard === 'true';
        }

        if (studentId) {
            where.studentId = { contains: studentId };
        }

        const users = await db.user.findMany({
            where,
            select: {
                id: true,
                user: true,
                name: true,
                avatar: true,
                phone: true,
                studentId: true,
                major: true,
                grade: true,
                role: true,
                isBlackCard: true,
                blackCardExpireAt: true,
                blackCardActivatedAt: true,
                createdAt: true,
                updatedAt: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return ResponseUtil.success({ users });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'UNAUTHORIZED') {
                return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
            }
            if (error.message === 'FORBIDDEN') {
                return ResponseUtil.authError(ERROR_MESSAGES.ADMIN_REQUIRED, 403);
            }
        }
        return ResponseUtil.serverError('获取用户列表失败', error as Error);
    }
}

export async function POST(request: NextRequest) {
    try {
        const authUser = await requireAdmin(request);
        const body = await request.json();

        // 验证必填字段
        if (!body.user || !body.name || !body.studentId || !body.phone) {
            return ResponseUtil.error('缺少必填字段');
        }

        // 检查用户名是否已存在
        const existingUser = await db.user.findUnique({
            where: { user: body.user },
        });

        if (existingUser) {
            return ResponseUtil.error('用户名已存在');
        }

        // 检查学号是否已存在
        const existingStudentId = await db.user.findUnique({
            where: { studentId: body.studentId },
        });

        if (existingStudentId) {
            return ResponseUtil.error('学号已存在');
        }

        // 默认密码为 123456
        const DEFAULT_PASSWORD = '123456';
        const hashedPassword = hashPassword(DEFAULT_PASSWORD);

        // 创建用户
        const newUser = await db.user.create({
            data: {
                user: body.user,
                password: hashedPassword,
                name: body.name,
                studentId: body.studentId,
                phone: body.phone,
                major: body.major || '',
                grade: body.grade || 0,
                avatar: body.avatar || '',
                role: 'USER', // 新创建的用户默认为普通用户
            },
            select: {
                id: true,
                user: true,
                name: true,
                avatar: true,
                phone: true,
                studentId: true,
                major: true,
                grade: true,
                role: true,
                isBlackCard: true,
                blackCardExpireAt: true,
                blackCardActivatedAt: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        // 记录审计日志
        await createAuditLog({
            action: AuditAction.USER_CREATE,
            operatorId: authUser.userId,
            targetId: newUser.id,
            targetName: newUser.name,
            details: `创建用户: ${newUser.user} (${newUser.name})，默认密码: ${DEFAULT_PASSWORD}`,
        });

        return ResponseUtil.success({ user: newUser, defaultPassword: DEFAULT_PASSWORD });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'UNAUTHORIZED') {
                return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
            }
            if (error.message === 'FORBIDDEN') {
                return ResponseUtil.authError(ERROR_MESSAGES.ADMIN_REQUIRED, 403);
            }
        }
        return ResponseUtil.serverError('创建用户失败', error as Error);
    }
}
