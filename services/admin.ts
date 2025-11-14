import type { Parttime, Restaurant, ApiResponse, Config, ConfigFormData } from '@/types';
import type { Activity, ActivityFormData } from '@/types/activity';

import { apiClient } from './api-client';

export interface AdminStats {
    totalUsers: number;
    totalAdmins: number;
    regularUsers: number;
    totalRestaurants: number;
    totalParttime: number;
}

export interface AdminCheckResponse {
    isAdmin: boolean;
    user: {
        id: string;
        username: string;
        role: string;
    };
}

export interface PaginatedResponse<T> {
    list: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

/**
 * 管理员服务类
 * 提供所有管理员相关的API调用功能
 */
class AdminService {
    /**
     * 检查管理员权限
     */
    async checkAdminRole(): Promise<ApiResponse<AdminCheckResponse>> {
        return apiClient.get('/api/admin/check');
    }

    /**
     * 初始化第一个管理员
     */
    async initFirstAdmin(userId: string): Promise<ApiResponse<any>> {
        return apiClient.post('/api/admin/init-admin', { userId });
    }

    /**
     * 获取管理员统计数据
     */
    async getAdminStats(): Promise<ApiResponse<{ stats: AdminStats }>> {
        return apiClient.get('/api/admin/stats');
    }

    /**
     * 提升用户为管理员
     */
    async promoteUser(targetUserId: string): Promise<ApiResponse<any>> {
        return apiClient.post('/api/admin/promote-user', { targetUserId });
    }

    /**
     * 撤销用户的管理员权限
     */
    async demoteAdmin(targetUserId: string): Promise<ApiResponse<any>> {
        return apiClient.post('/api/admin/demote-admin', { targetUserId });
    }

    // ============ 兼职管理相关方法 ============

    /**
     * 获取兼职列表（管理员）
     */
    async getParttimeList(
        params: {
            page?: number;
            limit?: number;
            keyword?: string;
            type?: string;
        } = {}
    ): Promise<ApiResponse<{ list: Parttime[]; pagination: any }>> {
        const queryParams = new URLSearchParams();

        if (params.page) queryParams.append('page', params.page.toString());
        if (params.limit) queryParams.append('limit', params.limit.toString());
        if (params.keyword) queryParams.append('keyword', params.keyword);
        if (params.type) queryParams.append('type', params.type);

        const query = queryParams.toString();
        return apiClient.get(`/api/admin/parttime${query ? `?${query}` : ''}`);
    }

    /**
     * 创建兼职（管理员）
     */
    async createParttime(data: {
        name: string;
        type: string;
        salary: string;
        worktime: string;
        location: string;
        description: string;
        contact: string;
        requirements?: string;
    }): Promise<ApiResponse<Parttime>> {
        return apiClient.post('/api/admin/parttime', data);
    }

    /**
     * 更新兼职信息（管理员）
     */
    async updateParttime(
        id: string,
        data: {
            name?: string;
            type?: string;
            salary?: string;
            worktime?: string;
            location?: string;
            description?: string;
            contact?: string;
            requirements?: string;
        }
    ): Promise<ApiResponse<Parttime>> {
        return apiClient.put(`/api/admin/parttime/${id}`, data);
    }

    /**
     * 删除兼职（管理员）
     */
    async deleteParttime(id: string): Promise<ApiResponse<null>> {
        return apiClient.delete(`/api/admin/parttime/${id}`);
    }

    // ============ 餐厅管理相关方法 ============

    /**
     * 获取餐厅列表（管理员）
     */
    async getRestaurantList(
        params: {
            page?: number;
            limit?: number;
            keyword?: string;
            type?: string;
        } = {}
    ): Promise<ApiResponse<{ list: Restaurant[]; pagination: any }>> {
        const queryParams = new URLSearchParams();

        if (params.page) queryParams.append('page', params.page.toString());
        if (params.limit) queryParams.append('limit', params.limit.toString());
        if (params.keyword) queryParams.append('keyword', params.keyword);
        if (params.type) queryParams.append('type', params.type);

        const query = queryParams.toString();
        return apiClient.get(`/api/admin/restaurant${query ? `?${query}` : ''}`);
    }

    /**
     * 创建餐厅（管理员）
     */
    async createRestaurant(data: {
        name: string;
        address: string;
        phone: string;
        qq?: string;
        wechat?: string;
        description: string;
        type: string;
        cover: string;
        openTime: string;
        locationDescription?: string;
        latitude: number;
        longitude: number;
        tags?: string[];
        preview?: string[];
        rating?: number;
        orderQrCode?: string;
        orderLink?: string;
        blackCardAccepted?: boolean;
        menuText?: string;
        menuImages?: string[];
    }): Promise<ApiResponse<Restaurant>> {
        return apiClient.post('/api/admin/restaurant', data);
    }

    /**
     * 更新餐厅信息（管理员）
     */
    async updateRestaurant(
        id: string,
        data: {
            name?: string;
            address?: string;
            phone?: string;
            qq?: string;
            wechat?: string;
            description?: string;
            type?: string;
            cover?: string;
            openTime?: string;
            locationDescription?: string;
            latitude?: number;
            longitude?: number;
            tags?: string[];
            preview?: string[];
            rating?: number;
            orderQrCode?: string;
            orderLink?: string;
            blackCardAccepted?: boolean;
            menuText?: string;
            menuImages?: string[];
        }
    ): Promise<ApiResponse<Restaurant>> {
        return apiClient.put(`/api/admin/restaurant/${id}`, data);
    }

    /**
     * 删除餐厅（管理员）
     */
    async deleteRestaurant(id: string): Promise<ApiResponse<null>> {
        return apiClient.delete(`/api/admin/restaurant/${id}`);
    }

    // ============ 其他内容管理相关方法 ============

    /**
     * 获取其他内容列表（管理员）- 生活和娱乐
     */
    async getContentList(
        params: {
            page?: number;
            limit?: number;
            keyword?: string;
            type?: string;
        } = {}
    ): Promise<ApiResponse<PaginatedResponse<Restaurant>>> {
        const queryParams = new URLSearchParams();

        if (params.page) queryParams.append('page', params.page.toString());
        if (params.limit) queryParams.append('limit', params.limit.toString());
        if (params.keyword) queryParams.append('keyword', params.keyword);
        if (params.type) queryParams.append('type', params.type);

        const query = queryParams.toString();
        return apiClient.get(`/api/admin/content${query ? `?${query}` : ''}`);
    }

    /**
     * 创建其他内容（管理员）- 生活和娱乐
     */
    async createContent(data: {
        name: string;
        address: string;
        phone: string;
        qq?: string;
        wechat?: string;
        description: string;
        type: string;
        cover: string;
        openTime: string;
        locationDescription?: string;
        latitude: number;
        longitude: number;
        tags?: string[];
        preview?: string[];
        rating?: number;
        orderQrCode?: string;
        orderLink?: string;
        blackCardAccepted?: boolean;
        menuText?: string;
        menuImages?: string[];
    }): Promise<ApiResponse<Restaurant>> {
        return apiClient.post('/api/admin/content', data);
    }

    /**
     * 更新其他内容信息（管理员）- 生活和娱乐
     */
    async updateContent(
        id: string,
        data: {
            name?: string;
            address?: string;
            phone?: string;
            qq?: string;
            wechat?: string;
            description?: string;
            type?: string;
            cover?: string;
            openTime?: string;
            locationDescription?: string;
            latitude?: number;
            longitude?: number;
            tags?: string[];
            preview?: string[];
            rating?: number;
            orderQrCode?: string;
            orderLink?: string;
            blackCardAccepted?: boolean;
            menuText?: string;
            menuImages?: string[];
        }
    ): Promise<ApiResponse<Restaurant>> {
        return apiClient.put(`/api/admin/content/${id}`, data);
    }

    /**
     * 删除其他内容（管理员）- 生活和娱乐
     */
    async deleteContent(id: string): Promise<ApiResponse<null>> {
        return apiClient.delete(`/api/admin/content/${id}`);
    }

    // ============ 活动管理相关方法 ============

    /**
     * 获取活动列表（管理员）
     */
    async getActivityList(
        params: {
            page?: number;
            limit?: number;
            keyword?: string;
            status?: string;
            enabled?: boolean;
        } = {}
    ): Promise<ApiResponse<PaginatedResponse<Activity>>> {
        const queryParams = new URLSearchParams();

        if (params.page) queryParams.append('page', params.page.toString());
        if (params.limit) queryParams.append('limit', params.limit.toString());
        if (params.keyword) queryParams.append('keyword', params.keyword);
        if (params.status) queryParams.append('status', params.status);
        if (params.enabled !== undefined) queryParams.append('enabled', params.enabled.toString());

        const query = queryParams.toString();
        return apiClient.get(`/api/admin/activity${query ? `?${query}` : ''}`);
    }

    /**
     * 创建活动（管理员）
     */
    async createActivity(data: ActivityFormData): Promise<ApiResponse<Activity>> {
        return apiClient.post('/api/admin/activity', data);
    }

    /**
     * 更新活动信息（管理员）
     */
    async updateActivity(
        id: string,
        data: Partial<ActivityFormData>
    ): Promise<ApiResponse<Activity>> {
        return apiClient.put(`/api/admin/activity/${id}`, data);
    }

    /**
     * 删除活动（管理员）
     */
    async deleteActivity(id: string): Promise<ApiResponse<null>> {
        return apiClient.delete(`/api/admin/activity/${id}`);
    }

    // ============ 配置管理相关方法 ============

    /**
     * 获取配置列表（管理员）
     */
    async getConfigList(
        params: {
            page?: number;
            limit?: number;
            keyword?: string;
        } = {}
    ): Promise<ApiResponse<PaginatedResponse<Config>>> {
        const queryParams = new URLSearchParams();

        if (params.page) queryParams.append('page', params.page.toString());
        if (params.limit) queryParams.append('limit', params.limit.toString());
        if (params.keyword) queryParams.append('keyword', params.keyword);

        const query = queryParams.toString();
        return apiClient.get(`/api/admin/config${query ? `?${query}` : ''}`);
    }

    /**
     * 获取单个配置（管理员）
     */
    async getConfig(key: string): Promise<ApiResponse<Config | null>> {
        return apiClient.get(`/api/admin/config?key=${encodeURIComponent(key)}`);
    }

    /**
     * 创建配置（管理员）
     */
    async createConfig(data: ConfigFormData): Promise<ApiResponse<Config>> {
        return apiClient.post('/api/admin/config', data);
    }

    /**
     * 更新配置（管理员）
     */
    async updateConfig(key: string, data: Partial<ConfigFormData>): Promise<ApiResponse<Config>> {
        return apiClient.put(`/api/admin/config/${encodeURIComponent(key)}`, data);
    }

    /**
     * 删除配置（管理员）
     */
    async deleteConfig(key: string): Promise<ApiResponse<null>> {
        return apiClient.delete(`/api/admin/config/${encodeURIComponent(key)}`);
    }

    // ============ 美食口令相关方法 ============

    /**
     * 获取口令历史（管理员）
     */
    async getFoodPasswordHistory(params: { page?: number; limit?: number } = {}) {
        const queryParams = new URLSearchParams();
        if (params.page) queryParams.append('page', params.page.toString());
        if (params.limit) queryParams.append('limit', params.limit.toString());
        const query = queryParams.toString();
        return apiClient.get(`/api/admin/food-password${query ? `?${query}` : ''}`);
    }

    /**
     * 设置今日口令并记录历史（管理员）
     */
    async setFoodPassword(data: { password: string; description?: string }) {
        return apiClient.post('/api/admin/food-password', data);
    }

    // ============ 奖池与中奖者管理 ============
    async listPrizes(params: { page?: number; limit?: number; keyword?: string } = {}) {
        const query = new URLSearchParams();
        if (params.page) query.append('page', params.page.toString());
        if (params.limit) query.append('limit', params.limit.toString());
        if (params.keyword) query.append('keyword', params.keyword);
        const search = query.toString();
        return apiClient.get(`/api/admin/food-password/prizes${search ? `?${search}` : ''}`);
    }

    async createPrize(data: { seq?: string; title: string; restaurantId?: string }) {
        return apiClient.post('/api/admin/food-password/prizes', data);
    }

    async updatePrize(data: {
        id: string;
        seq?: string;
        title?: string;
        restaurantId?: string | null;
    }) {
        return apiClient.put('/api/admin/food-password/prizes', data);
    }

    async deletePrize(id: string) {
        return apiClient.delete(`/api/admin/food-password/prizes?id=${id}`);
    }

    async bulkCreatePrizes(items: Array<{ title: string; seq?: string; restaurantId?: string }>) {
        return apiClient.post('/api/admin/food-password/prizes/bulk', { items });
    }

    async bulkDeletePrizes(payload: { ids?: string[]; seqs?: string[] }) {
        return apiClient.post('/api/admin/food-password/prizes/bulk-delete', payload);
    }

    async listWinners(
        params: {
            date?: string;
            page?: number;
            limit?: number;
            keyword?: string;
            prizeSeq?: string;
        } = {}
    ) {
        const q = new URLSearchParams();
        if (params.date) q.append('date', params.date);
        if (params.page) q.append('page', params.page.toString());
        if (params.limit) q.append('limit', params.limit.toString());
        if (params.keyword) q.append('keyword', params.keyword);
        if (params.prizeSeq) q.append('prizeSeq', params.prizeSeq);
        return apiClient.get(
            `/api/admin/food-password/winners${q.toString() ? `?${q.toString()}` : ''}`
        );
    }

    async addWinner(data: { name: string; prizeSeq: string; date?: string; prizeId?: string }) {
        return apiClient.post('/api/admin/food-password/winners', data);
    }

    async deleteWinner(id: string) {
        return apiClient.delete(`/api/admin/food-password/winners?id=${id}`);
    }

    async bulkAddWinners(
        items: Array<{
            name: string;
            prizeSeq: string;
            date?: string;
        }>
    ) {
        return apiClient.post('/api/admin/food-password/winners/bulk', { items });
    }

    async bulkDeleteWinners(payload: { ids?: string[]; date?: string }) {
        return apiClient.post('/api/admin/food-password/winners/bulk-delete', payload);
    }

    // ============ 用户管理相关方法 ============

    /**
     * 创建用户
     */
    async createUser(data: {
        user: string;
        name: string;
        studentId: string;
        phone: string;
        major?: string;
        grade?: number;
        avatar?: string;
    }): Promise<ApiResponse<{ user: any; defaultPassword: string }>> {
        return apiClient.post('/api/admin/users', data);
    }

    /**
     * 获取用户列表
     */
    async getUsers(params?: {
        name?: string;
        role?: string;
        grade?: number;
        major?: string;
        isBlackCard?: boolean;
        studentId?: string;
    }): Promise<ApiResponse<{ users: any[] }>> {
        const queryParams = new URLSearchParams();

        if (params?.name) queryParams.append('name', params.name);
        if (params?.role) queryParams.append('role', params.role);
        if (params?.grade) queryParams.append('grade', params.grade.toString());
        if (params?.major) queryParams.append('major', params.major);
        if (params?.isBlackCard !== undefined)
            queryParams.append('isBlackCard', params.isBlackCard.toString());
        if (params?.studentId) queryParams.append('studentId', params.studentId);

        const query = queryParams.toString();
        return apiClient.get(`/api/admin/users${query ? `?${query}` : ''}`);
    }

    /**
     * 更新用户信息
     */
    async updateUser(
        id: string,
        data: {
            name?: string;
            phone?: string;
            major?: string;
            grade?: number;
            avatar?: string;
        }
    ): Promise<ApiResponse<{ user: any }>> {
        return apiClient.put(`/api/admin/users/${id}`, data);
    }

    /**
     * 删除用户
     */
    async deleteUser(id: string): Promise<ApiResponse<{ message: string }>> {
        return apiClient.delete(`/api/admin/users/${id}`);
    }

    /**
     * 重置用户密码
     */
    async resetUserPassword(
        id: string
    ): Promise<ApiResponse<{ message: string; defaultPassword: string }>> {
        return apiClient.put(`/api/admin/users/${id}/password`, {});
    }

    /**
     * 设置黑卡状态
     */
    async setBlackCard(
        id: string,
        data: {
            isBlackCard: boolean;
        }
    ): Promise<ApiResponse<{ user: any }>> {
        return apiClient.put(`/api/admin/users/${id}/black-card`, data);
    }

    /**
     * 修改用户角色
     */
    async updateUserRole(
        id: string,
        role: 'USER' | 'HELPER' | 'ADMIN'
    ): Promise<ApiResponse<{ user: any }>> {
        return apiClient.put(`/api/admin/users/${id}/role`, { role });
    }

    // ============ 审计日志相关方法 ============

    /**
     * 获取审计日志
     */
    async getAuditLogs(params?: {
        operatorId?: string;
        action?: string;
        targetId?: string;
        limit?: number;
        offset?: number;
    }): Promise<ApiResponse<{ logs: any[]; total: number; limit: number; offset: number }>> {
        const queryParams = new URLSearchParams();

        if (params?.operatorId) queryParams.append('operatorId', params.operatorId);
        if (params?.action) queryParams.append('action', params.action);
        if (params?.targetId) queryParams.append('targetId', params.targetId);
        if (params?.limit) queryParams.append('limit', params.limit.toString());
        if (params?.offset) queryParams.append('offset', params.offset.toString());

        const query = queryParams.toString();
        return apiClient.get(`/api/admin/audit-logs${query ? `?${query}` : ''}`);
    }
}

// 导出单例实例
export const adminService = new AdminService();
