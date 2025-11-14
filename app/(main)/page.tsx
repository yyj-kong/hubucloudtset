'use client';

import type { Activity } from '@/types/activity';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { X, EyeOff, Sparkles } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { Modal, ModalContent, ModalBody, Button, useDisclosure } from '@heroui/react';

import { HeroCarousel } from '@/components/hero-carousel';
import { ImageViewer } from '@/components/common/image-viewer';
import { CampusNetworkPrompt } from '@/components/common/campus-network-prompt';
import { useMiniappMode } from '@/hooks/useMiniappMode';

const STORAGE_KEY_PREFIX = 'activity_hidden_';
const STORAGE_KEY_LAST_SHOWN = 'activity_last_shown_';

type Service = {
    id: string;
    title: string;
    href: string;
    icon: string; // lucide 图标名
    description: string;
    color: string; // 后台配置的颜色，hex 或者 tailwind class
    order: number;
    isComingSoon?: boolean;
    isExternal?: boolean;
};

export default function Home() {
    const [modalActivity, setModalActivity] = useState<Activity | null>(null);
    const [pendingUrl, setPendingUrl] = useState<string | null>(null);
    const { isOpen, onOpen, onClose } = useDisclosure();
    const {
        isOpen: isComingSoonOpen,
        onOpen: onComingSoonOpen,
        onClose: onComingSoonClose,
    } = useDisclosure();
    const { isMiniappMode } = useMiniappMode();
    const [services, setServices] = useState<Service[]>([]);
    const [_loadingServices, setLoadingServices] = useState<boolean>(true);

    // 加载首页服务
    useEffect(() => {
        const load = async () => {
            try {
                const res = await fetch('/api/home-services', { cache: 'no-store' });
                const json = await res.json();
                if (json.status === 'success' && json.data) {
                    setServices(json.data as Service[]);
                }
            } catch (e) {
                console.error('加载服务失败', e);
            } finally {
                setLoadingServices(false);
            }
        };
        load();
    }, []);

    // 根据小程序模式过滤服务
    const filteredServices = useMemo(() => {
        if (isMiniappMode) {
            return services.filter((s) => !s.isExternal);
        }
        return services;
    }, [services, isMiniappMode]);

    useEffect(() => {
        // 首页加载时检查是否需要显示活动弹窗
        fetchAndShowActivity();
    }, []);

    const fetchAndShowActivity = async () => {
        try {
            const response = await fetch('/api/activity');
            const result = await response.json();

            if (result.status === 'success' && result.data) {
                const enabledActivities = result.data.filter((a: Activity) => a.enabled);
                checkAndShowModal(enabledActivities);
            }
        } catch (error) {
            console.error('获取活动失败:', error);
        }
    };

    // 检查并显示弹窗
    const checkAndShowModal = (acts: Activity[]) => {
        if (acts.length === 0) return;

        const now = Date.now();
        const today = new Date().toDateString();

        for (const activity of acts) {
            // 检查是否在七天内隐藏
            const hiddenUntil = localStorage.getItem(STORAGE_KEY_PREFIX + activity.id);
            if (hiddenUntil) {
                const hiddenUntilTime = parseInt(hiddenUntil);
                if (now < hiddenUntilTime) continue; // 仍在隐藏期内
            }

            // 检查今天是否已显示过
            const lastShown = localStorage.getItem(STORAGE_KEY_LAST_SHOWN + activity.id);
            const lastShownDate = lastShown ? new Date(parseInt(lastShown)).toDateString() : null;

            if (lastShownDate !== today) {
                // 记录本次显示时间
                localStorage.setItem(STORAGE_KEY_LAST_SHOWN + activity.id, now.toString());
                // 显示弹窗
                setModalActivity(activity);
                break;
            }
        }
    };

    // 七天内不再显示
    const handleHideForSevenDays = (activityId: string) => {
        const now = Date.now();
        const sevenDaysLater = now + 7 * 24 * 60 * 60 * 1000; // 7天后的时间戳
        localStorage.setItem(STORAGE_KEY_PREFIX + activityId, sevenDaysLater.toString());
        setModalActivity(null);
    };

    // 处理外部链接点击
    const handleServiceClick = (e: React.MouseEvent, href: string, isComingSoon?: boolean) => {
        // 处理"开发中"功能
        if (isComingSoon) {
            e.preventDefault();
            onComingSoonOpen();
            return;
        }
        // 判断是否为外部链接
        if (href.startsWith('http://') || href.startsWith('https://')) {
            e.preventDefault();
            // 只有校园网登录需要提示
            if (href.startsWith('http://122.204.223.188/')) {
                setPendingUrl(href);
                onOpen();
            } else {
                // 其他外部链接直接打开
                window.open(href, '_blank');
            }
        }
    };

    // 确认跳转
    const handleConfirmNavigation = () => {
        if (pendingUrl) {
            window.open(pendingUrl, '_blank');
            setPendingUrl(null);
        }
    };

    return (
        <>
            <div className="min-h-full">
                {/* 轮播图区域 */}
                <section className="w-full mb-6 md:mb-8 lg:mb-12">
                    <div className="max-w-7xl mx-auto">
                        <HeroCarousel />
                    </div>
                </section>

                {/* 服务网格区域 */}
                <section className="w-full">
                    <div className="max-w-7xl mx-auto">
                        <div className="text-center mb-6 md:mb-8 lg:mb-12">
                            <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-3 md:mb-4">
                                校园服务
                            </h2>
                            <p className="text-sm md:text-base lg:text-lg text-default-600">
                                为湖大学子提供便捷的校园生活服务
                            </p>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3 md:gap-4 lg:gap-6">
                            {filteredServices.map((service) => {
                                const iconName =
                                    service.icon === 'HomeIcon' ? 'Home' : service.icon;
                                const Icon = (LucideIcons as any)[iconName] || Sparkles;
                                const isTailwindColor =
                                    typeof service.color === 'string' &&
                                    !service.color.startsWith('#');
                                const isHot =
                                    service.href === '/food-password' ||
                                    service.title.includes('美食口令');
                                return (
                                    <Link
                                        key={service.id}
                                        href={service.href}
                                        onClick={(e) =>
                                            handleServiceClick(
                                                e,
                                                service.href,
                                                service.isComingSoon
                                            )
                                        }
                                        className="relative rounded-xl p-4 md:p-6 lg:p-8 text-center transition-all duration-300 hover:shadow-lg hover:scale-105 bg-default-50 hover:bg-default-100 group"
                                    >
                                        {isHot && (
                                            <span className="absolute right-2 top-2 z-10 bg-red-500 text-white text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-full shadow-sm">
                                                HOT
                                            </span>
                                        )}
                                        <div className="flex flex-col items-center space-y-2 md:space-y-3 lg:space-y-4">
                                            <div
                                                className={`p-3 md:p-4 lg:p-5 rounded-full transition-all duration-300 group-hover:scale-110 ${isTailwindColor ? service.color : ''}`}
                                                style={
                                                    isTailwindColor
                                                        ? undefined
                                                        : { backgroundColor: service.color }
                                                }
                                            >
                                                <Icon
                                                    size={24}
                                                    className={`${isTailwindColor ? '' : 'text-white'} md:w-6 md:h-6 lg:w-8 lg:h-8`}
                                                />
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-sm md:text-base lg:text-lg mb-1">
                                                    {service.title}
                                                </h3>
                                                <p className="text-xs md:text-sm lg:text-base text-default-600">
                                                    {service.description}
                                                </p>
                                            </div>
                                            {service.isComingSoon && (
                                                <span className="mt-1 inline-block text-xs text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded">
                                                    即将开放
                                                </span>
                                            )}
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                </section>
            </div>

            {/* 活动自动弹窗 */}
            {modalActivity && (
                <Modal
                    isOpen={true}
                    onClose={() => setModalActivity(null)}
                    size="2xl"
                    scrollBehavior="inside"
                    hideCloseButton
                    classNames={{
                        base: 'mx-4 mt-16',
                        body: 'p-4',
                    }}
                >
                    <ModalContent>
                        <ModalBody>
                            {/* 关闭按钮 */}
                            <div className="flex justify-end mb-2">
                                <Button
                                    isIconOnly
                                    size="sm"
                                    variant="light"
                                    onPress={() => setModalActivity(null)}
                                >
                                    <X size={20} />
                                </Button>
                            </div>

                            {/* 内容 */}
                            <div className="space-y-4">
                                <p className="text-default-700 whitespace-pre-wrap">
                                    {modalActivity.content}
                                </p>

                                {/* 图片 */}
                                {modalActivity.images.length > 0 && (
                                    <div
                                        className={`grid gap-2 ${
                                            modalActivity.images.length === 1
                                                ? 'grid-cols-1'
                                                : modalActivity.images.length === 2 ||
                                                    modalActivity.images.length === 4
                                                  ? 'grid-cols-2'
                                                  : 'grid-cols-3'
                                        }`}
                                    >
                                        {modalActivity.images.map((img, index) => (
                                            <ImageViewer
                                                key={index}
                                                src={img}
                                                alt={`活动图片 ${index + 1}`}
                                                thumbnailClassName="rounded-lg aspect-square"
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* 底部按钮 */}
                            <div className="flex gap-2 mt-6">
                                <Button
                                    variant="flat"
                                    color="default"
                                    className="flex-1"
                                    startContent={<EyeOff size={16} />}
                                    onPress={() => handleHideForSevenDays(modalActivity.id)}
                                >
                                    七天内不再显示
                                </Button>
                                <Button
                                    color="primary"
                                    className="flex-1"
                                    onPress={() => setModalActivity(null)}
                                >
                                    知道了
                                </Button>
                            </div>
                        </ModalBody>
                    </ModalContent>
                </Modal>
            )}

            {/* 校园网提示弹窗 */}
            <CampusNetworkPrompt
                isOpen={isOpen}
                onClose={onClose}
                onConfirm={handleConfirmNavigation}
                targetUrl={pendingUrl || undefined}
            />

            {/* 开发中提示弹窗 */}
            <Modal isOpen={isComingSoonOpen} onClose={onComingSoonClose} size="sm">
                <ModalContent>
                    <ModalBody className="py-6">
                        <div className="text-center space-y-4">
                            <div className="flex justify-center">
                                <div className="p-4 bg-pink-50 rounded-full">
                                    <Sparkles size={32} className="text-pink-600" />
                                </div>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold mb-2">功能开发中</h3>
                                <p className="text-default-600 text-sm">敬请期待...</p>
                            </div>
                            <Button color="primary" onPress={onComingSoonClose} className="w-full">
                                知道了
                            </Button>
                        </div>
                    </ModalBody>
                </ModalContent>
            </Modal>
        </>
    );
}
