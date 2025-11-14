'use client';

import type { FoodPasswordResponseWithWinners } from '@/types';

import { useState, useEffect } from 'react';
import { Card, CardBody, Button, Spinner, Chip, Pagination } from '@heroui/react';
import { Lock, Unlock, Clock, Copy, Check, Trophy } from 'lucide-react';

export default function FoodPasswordPage() {
    const [passwordData, setPasswordData] = useState<FoodPasswordResponseWithWinners | null>(null);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());

    // 获取美食口令
    const fetchPassword = async () => {
        try {
            const response = await fetch('/api/food-password');
            const result = await response.json();

            if (result.status === 'success' && result.data) {
                setPasswordData(result.data as FoodPasswordResponseWithWinners);
            }
        } catch (error) {
            console.error('获取美食口令失败:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPassword();

        // 每分钟刷新一次数据
        const interval = setInterval(() => {
            fetchPassword();
        }, 60000);

        return () => clearInterval(interval);
    }, []);

    // 更新当前时间
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    // 复制口令到剪贴板
    const handleCopy = async () => {
        if (passwordData?.password) {
            try {
                await navigator.clipboard.writeText(passwordData.password);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            } catch (error) {
                console.error('复制失败:', error);
                alert('复制失败，请手动复制');
            }
        }
    };

    // 格式化时间
    const formatTime = (date: Date) => {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const seconds = String(date.getSeconds()).padStart(2, '0');
        return `${hours}:${minutes}:${seconds}`;
    };

    // 后端已去除数量限制，这里不再截断
    const winners = passwordData?.winners ?? [];

    // 分页状态
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(50);
    const totalPages = Math.max(1, Math.ceil(winners.length / pageSize));
    const pageStart = (page - 1) * pageSize;
    const displayedWinners = winners.slice(pageStart, pageStart + pageSize);

    // 当名单或每页条数变化时，重置到第一页
    useEffect(() => {
        setPage(1);
    }, [winners.length, pageSize]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Spinner size="lg" />
            </div>
        );
    }

    return (
        <div className="min-h-screen p-4 md:p-8">
            <div className="max-w-2xl mx-auto">
                {/* 页面标题 */}
                <div className="text-center mb-8 pt-6">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        {passwordData?.available ? (
                            <Unlock className="w-10 h-10 text-success" />
                        ) : (
                            <Lock className="w-10 h-10 text-danger" />
                        )}
                        <h1 className="text-3xl md:text-4xl font-bold">美食口令</h1>
                    </div>
                    <p className="text-default-600 text-sm md:text-base">
                        06:00-12:00 公布前半部分 · 12:00-22:00 公布后半部分 · 22:00-24:00 公布全部
                    </p>
                </div>

                {/* 当前时间显示 */}
                <Card className="mb-6">
                    <CardBody className="text-center py-4">
                        <div className="flex items-center justify-center gap-2 text-default-600 mb-2">
                            <Clock className="w-4 h-4" />
                            <span className="text-sm">当前时间</span>
                        </div>
                        <div className="text-2xl md:text-3xl font-mono font-bold">
                            {formatTime(currentTime)}
                        </div>
                    </CardBody>
                </Card>

                {/* 口令卡片 */}
                <Card className="mb-6">
                    <CardBody className="p-6 md:p-8">
                        {passwordData?.available ? (
                            // 口令已开放
                            <div className="space-y-6">
                                <div className="flex items-center justify-center gap-2">
                                    <Chip color="success" variant="flat" size="lg">
                                        口令已开放
                                    </Chip>
                                </div>

                                {passwordData.password ? (
                                    <div>
                                        <p className="text-center text-sm text-default-600 mb-4">
                                            {passwordData.message || '今日美食口令'}
                                        </p>
                                        <div className="bg-default-100 p-6 rounded-lg text-center">
                                            <div className="text-3xl md:text-4xl font-bold font-mono tracking-wider break-all">
                                                {passwordData.password}
                                            </div>
                                        </div>

                                        {passwordData.description && (
                                            <p className="text-center text-sm text-default-600 mt-4">
                                                {passwordData.description}
                                            </p>
                                        )}

                                        <div className="flex justify-center mt-6">
                                            <Button
                                                color={copied ? 'success' : 'primary'}
                                                variant="flat"
                                                onPress={handleCopy}
                                                startContent={
                                                    copied ? (
                                                        <Check className="w-4 h-4" />
                                                    ) : (
                                                        <Copy className="w-4 h-4" />
                                                    )
                                                }
                                            >
                                                {copied ? '已复制' : '复制口令'}
                                            </Button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-8">
                                        <p className="text-default-600">
                                            今日口令尚未设置，请稍后再试
                                        </p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            // 口令未开放
                            <div className="space-y-6 text-center">
                                <div className="flex items-center justify-center gap-2">
                                    <Chip color="danger" variant="flat" size="lg">
                                        口令未开放
                                    </Chip>
                                </div>

                                <div className="py-8">
                                    <div className="mb-4">
                                        <Lock className="w-20 h-20 mx-auto text-default-300" />
                                    </div>
                                    <p className="text-lg mb-2">{passwordData?.message}</p>
                                    <p className="text-sm text-default-500">
                                        开放规则：06:00-12:00 前半部分 · 12:00-22:00 后半部分 ·
                                        22:00-24:00 全部
                                    </p>
                                </div>

                                <div className="bg-default-100 p-4 rounded-lg">
                                    <p className="text-sm text-default-600">
                                        💡 温馨提示：口令将在每天 22:00
                                        准时开放，获取后请前往湖大阳逻交流群参与今日抽奖
                                    </p>
                                </div>
                            </div>
                        )}
                    </CardBody>
                </Card>

                {/* 今日中奖名单 */}
                {winners.length > 0 && (
                    <Card className="mb-6">
                        <CardBody className="p-6 md:p-8 space-y-6">
                            <div className="flex items-center gap-2 justify-center">
                                <Trophy className="w-5 h-5 text-warning" />
                                <h2 className="text-xl font-semibold">
                                    {passwordData?.winnersDate
                                        ? `${passwordData.winnersDate} 中奖名单`
                                        : '中奖名单'}
                                    {`（共 ${winners.length} 位）`}
                                </h2>
                            </div>
                            <div className="flex items-center justify-between flex-wrap gap-3 text-sm text-default-500">
                                <div>
                                    {passwordData?.winnersDate && (
                                        <span>
                                            名单日期：{passwordData.winnersDate}
                                            （按北京时间，日界为每日 22:00）
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3">
                                    <label className="flex items-center gap-2">
                                        <span className="whitespace-nowrap">每页</span>
                                        <select
                                            className="rounded-md border-default-200 bg-transparent px-2 py-1 text-sm"
                                            value={pageSize}
                                            onChange={(e) => setPageSize(parseInt(e.target.value))}
                                        >
                                            <option value={20}>20</option>
                                            <option value={50}>50</option>
                                            <option value={100}>100</option>
                                        </select>
                                        <span className="whitespace-nowrap">条</span>
                                    </label>
                                    <span className="whitespace-nowrap">
                                        第 {page} / {totalPages} 页
                                    </span>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {displayedWinners.map((winner, index) => (
                                    <div
                                        key={
                                            winner.id ??
                                            `${winner.prizeSeq}-${winner.name}-${pageStart + index}`
                                        }
                                        className="flex items-center justify-between gap-3 rounded-md bg-default-100 px-3 py-2 text-sm"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="w-10 font-mono text-xs text-default-500">
                                                {String(
                                                    winner.prizeSeq ?? pageStart + index + 1
                                                ).padStart(2, '0')}
                                            </span>
                                            <span className="font-medium text-default-700 truncate">
                                                {winner.name}
                                            </span>
                                        </div>
                                        {winner.prize?.restaurant?.id ? (
                                            <a
                                                href={`/food/${winner.prize.restaurant.id}`}
                                                className="text-xs text-primary-500 truncate hover:underline"
                                            >
                                                {winner.prize.title}
                                            </a>
                                        ) : (
                                            <span className="text-xs text-default-500 truncate">
                                                {winner.prize?.title || '未标记奖品'}
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                            {totalPages > 1 && (
                                <div className="flex justify-center pt-2">
                                    <Pagination
                                        isCompact
                                        showControls
                                        total={totalPages}
                                        page={page}
                                        onChange={setPage}
                                    />
                                </div>
                            )}
                            <p className="text-center text-xs text-default-400">
                                若中奖信息有误，请联系管理员协助更正
                            </p>
                        </CardBody>
                    </Card>
                )}

                {/* 使用说明 */}
                <Card>
                    <CardBody className="p-6">
                        <h3 className="font-semibold text-lg mb-4 text-center">使用说明</h3>
                        <div className="space-y-3 text-sm text-default-600">
                            <div className="flex gap-3">
                                <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-xs">
                                    1
                                </span>
                                <p>每天 22:00 准时开放美食口令</p>
                            </div>
                            <div className="flex gap-3">
                                <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-xs">
                                    2
                                </span>
                                <p>
                                    复制口令后前往
                                    <strong className="text-primary">湖大阳逻交流群</strong>发送口令
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-xs">
                                    3
                                </span>
                                <p>
                                    在群内使用口令参与
                                    <strong className="text-primary">今日抽奖</strong>活动
                                </p>
                            </div>
                            <div className="flex gap-3">
                                <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-xs">
                                    4
                                </span>
                                <p>口令有效期至当天 24:00</p>
                            </div>
                            <div className="flex gap-3">
                                <span className="flex-shrink-0 w-6 h-6 bg-primary text-white rounded-full flex items-center justify-center text-xs">
                                    5
                                </span>
                                <p>每天的口令可能不同，请及时关注</p>
                            </div>
                        </div>
                    </CardBody>
                </Card>
            </div>
        </div>
    );
}
