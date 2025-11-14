import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil, ERROR_MESSAGES } from '@/lib/response';
import { requireAuth } from '@/lib/auth';

export async function GET(request: NextRequest) {
    try {
        const currentUser = await requireAuth(request);

        const user = await db.user.findUnique({
            where: { id: currentUser.userId },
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
            },
        });

        if (!user) {
            return ResponseUtil.clientError(ERROR_MESSAGES.USER_NOT_FOUND, 404);
        }

        return ResponseUtil.success(user);
    } catch (error) {
        if (error instanceof Error && error.message === 'UNAUTHORIZED') {
            return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
        }
        return ResponseUtil.serverError('获取用户信息失败', error as Error);
    }
}

export async function PUT(request: NextRequest) {
    try {
        const currentUser = await requireAuth(request);
        const body = await request.json();

        const updateData: any = {};

        // 只允许更新以下字段
        if (body.name !== undefined) updateData.name = body.name;
        if (body.phone !== undefined) updateData.phone = body.phone;
        if (body.major !== undefined) updateData.major = body.major;
        if (body.grade !== undefined) updateData.grade = parseInt(body.grade, 10);
        if (body.avatar !== undefined) updateData.avatar = body.avatar;

        const user = await db.user.update({
            where: { id: currentUser.userId },
            data: updateData,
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
            },
        });

        return ResponseUtil.success(user);
    } catch (error) {
        if (error instanceof Error && error.message === 'UNAUTHORIZED') {
            return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
        }
        return ResponseUtil.serverError('更新用户信息失败', error as Error);
    }
}
