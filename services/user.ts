import type { ApiResponse } from '@/types';

import { apiClient } from './api-client';

/**
 * 用户服务类
 * 提供用户个人相关的API调用功能
 */
class UserService {
    /**
     * 获取当前用户信息
     */
    async getCurrentUser(): Promise<ApiResponse<any>> {
        return apiClient.get('/api/users/me');
    }

    /**
     * 更新当前用户信息
     */
    async updateProfile(data: {
        name?: string;
        phone?: string;
        major?: string;
        grade?: number;
        avatar?: string;
    }): Promise<ApiResponse<any>> {
        return apiClient.put('/api/users/me', data);
    }

    /**
     * 修改密码
     */
    async changePassword(
        oldPassword: string,
        newPassword: string
    ): Promise<ApiResponse<{ message: string }>> {
        return apiClient.put('/api/users/me/password', { oldPassword, newPassword });
    }
}

// 导出单例实例
export const userService = new UserService();
