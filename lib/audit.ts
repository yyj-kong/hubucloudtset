import { db } from '@/lib/db';

export interface CreateAuditLogParams {
    action: string;
    operatorId: string;
    targetId?: string;
    targetName?: string;
    details?: string;
}

/**
 * 创建审计日志
 */
export async function createAuditLog(params: CreateAuditLogParams) {
    return await db.auditLog.create({
        data: {
            action: params.action,
            operatorId: params.operatorId,
            targetId: params.targetId,
            targetName: params.targetName,
            details: params.details,
        },
    });
}

/**
 * 审计日志操作类型常量
 */
export const AuditAction = {
    // 用户管理
    USER_CREATE: '创建用户',
    USER_UPDATE: '更新用户信息',
    USER_DELETE: '删除用户',
    USER_RESET_PASSWORD: '重置用户密码',
    USER_UPDATE_ROLE: '修改用户角色',
    USER_UPDATE_BLACK_CARD: '设置黑卡状态',

    // 餐厅管理
    RESTAURANT_CREATE: '创建餐厅',
    RESTAURANT_UPDATE: '更新餐厅',
    RESTAURANT_DELETE: '删除餐厅',

    // 兼职管理
    PARTTIME_CREATE: '创建兼职',
    PARTTIME_UPDATE: '更新兼职',
    PARTTIME_DELETE: '删除兼职',

    // 活动管理
    ACTIVITY_CREATE: '创建活动',
    ACTIVITY_UPDATE: '更新活动',
    ACTIVITY_DELETE: '删除活动',

    // 配置管理
    CONFIG_UPDATE: '更新配置',

    // 奖品管理
    PRIZE_CREATE: '创建奖品',
    PRIZE_UPDATE: '更新奖品',
    PRIZE_DELETE: '删除奖品',
    PRIZE_WINNER_CREATE: '添加中奖者',
    PRIZE_WINNER_DELETE: '删除中奖者',
} as const;
