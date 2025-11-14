import { NextRequest } from 'next/server';

import { db } from '@/lib/db';
import { ResponseUtil, ERROR_MESSAGES } from '@/lib/response';
import { requireHelper, requireAdmin } from '@/lib/auth';
import { createAuditLog, AuditAction } from '@/lib/audit';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireHelper(request);
        const { id } = await params;
        const body = await request.json();

        const existingUser = await db.user.findUnique({
            where: { id },
        });

        if (!existingUser) {
            return ResponseUtil.error('用户不存在', 404);
        }

        // 准备更新数据
        const updateData: any = {};

        if (body.name !== undefined) updateData.name = body.name;
        if (body.phone !== undefined) updateData.phone = body.phone;
        if (body.major !== undefined) updateData.major = body.major;
        if (body.grade !== undefined) updateData.grade = parseInt(body.grade, 10);
        if (body.avatar !== undefined) updateData.avatar = body.avatar;

        const updatedUser = await db.user.update({
            where: { id },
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
                updatedAt: true,
            },
        });

        // 记录审计日志
        await createAuditLog({
            action: AuditAction.USER_UPDATE,
            operatorId: user.userId,
            targetId: id,
            targetName: updatedUser.name,
            details: `更新了用户信息: ${Object.keys(updateData).join(', ')}`,
        });

        return ResponseUtil.success({ user: updatedUser });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'UNAUTHORIZED') {
                return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
            }
            if (error.message === 'FORBIDDEN') {
                return ResponseUtil.authError(ERROR_MESSAGES.ADMIN_REQUIRED, 403);
            }
        }
        return ResponseUtil.serverError('更新用户失败', error as Error);
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAdmin(request);
        const { id } = await params;

        const existingUser = await db.user.findUnique({
            where: { id },
        });

        if (!existingUser) {
            return ResponseUtil.error('用户不存在', 404);
        }

        // 防止删除自己
        if (id === user.userId) {
            return ResponseUtil.error('不能删除自己', 400);
        }

        await db.user.delete({
            where: { id },
        });

        // 记录审计日志
        await createAuditLog({
            action: AuditAction.USER_DELETE,
            operatorId: user.userId,
            targetId: id,
            targetName: existingUser.name,
            details: `删除了用户 ${existingUser.name} (${existingUser.studentId})`,
        });

        return ResponseUtil.success({ message: '用户删除成功' });
    } catch (error) {
        if (error instanceof Error) {
            if (error.message === 'UNAUTHORIZED') {
                return ResponseUtil.authError(ERROR_MESSAGES.UNAUTHORIZED);
            }
            if (error.message === 'FORBIDDEN') {
                return ResponseUtil.authError(ERROR_MESSAGES.ADMIN_REQUIRED, 403);
            }
        }
        return ResponseUtil.serverError('删除用户失败', error as Error);
    }
}
