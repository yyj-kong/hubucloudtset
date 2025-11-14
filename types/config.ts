/**
 * 配置项类型定义
 */
export interface Config {
    id: string;
    key: string;
    value: string;
    description?: string | null;
    createdAt: string;
    updatedAt: string;
}

/**
 * 配置表单数据类型
 */
export interface ConfigFormData {
    key: string;
    value: string;
    description?: string;
}

/**
 * 美食口令响应类型
 */
export interface FoodPasswordResponse {
    available: boolean;
    password: string | null;
    message: string;
    description?: string | null;
}

export interface Prize {
    id: string;
    seq: string;
    title: string;
    restaurantId?: string | null;
    restaurant?: {
        id: string;
        name: string;
        address?: string | null;
    } | null;
    createdAt: string;
    updatedAt?: string;
}

export interface PrizeWinnerItem {
    id: string;
    date: string;
    name: string;
    prizeSeq: string;
    prize?: Prize | null;
    createdAt: string;
}

// 在口令公开接口中返回当天的中奖名单
export interface FoodPasswordResponseWithWinners extends FoodPasswordResponse {
    winners?: PrizeWinnerItem[];
    // 当期名单所属日期（YYYY-MM-DD，按北京时间且以 22:00 为日界）
    winnersDate?: string;
}

/**
 * 美食口令历史项
 */
export interface FoodPasswordHistoryItem {
    id: string;
    date: string;
    password: string;
    description?: string | null;
    createdAt: string;
}
