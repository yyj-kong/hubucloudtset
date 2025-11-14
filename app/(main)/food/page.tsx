'use client';

import { useState, useEffect, useRef, useCallback, Suspense, useMemo } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, Chip, Pagination, Input, Button } from '@heroui/react';
import { MapPin, Star, Loader2, Search, Copy, Navigation, Navigation2 } from 'lucide-react';
import { toast } from 'sonner';
import Image from 'next/image';

import { ImageViewer } from '@/components/common/image-viewer';
import { Restaurant, RestaurantSearchItem, RestaurantTypeLabels } from '@/types/restaurant';
import { searchRestaurants, getCachedSearchData, setCachedSearchData } from '@/lib/search-utils';

// 分类到后端枚举的映射
const categoryToTypeMap: Record<string, string> = {
    校园食堂: 'campusfood',
    主食: 'mainfood',
    饮品店: 'drinks',
    夜市: 'nightmarket',
    水果: 'fruit',
    甜品: 'dessert',
    小吃: 'snacks',
};

// API请求函数
const fetchRestaurants = async (endpoint: string, params: Record<string, any> = {}) => {
    const query = new URLSearchParams();
    Object.keys(params).forEach((key) => {
        if (params[key] !== undefined && params[key] !== '') {
            query.append(key, params[key].toString());
        }
    });

    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
    const url = `${API_BASE_URL}/restaurants${endpoint}?${query}`;

    try {
        const response = await fetch(url);
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API请求失败:', error);
        throw error;
    }
};

const categories = ['全部', '校园食堂', '主食', '饮品店', '夜市', '水果', '甜品', '小吃'];
const locationTagPresets = ['正门', '侧门', '食堂', '美食广场'];

const toRad = (value: number) => (value * Math.PI) / 180;

const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number) => {
    const R = 6371000; // 地球半径（米）
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
};

const formatDistanceValue = (distance?: number) => {
    if (distance === undefined || Number.isNaN(distance)) {
        return '';
    }

    if (distance < 1000) {
        return `${Math.round(distance)} 米`;
    }

    const km = distance / 1000;
    return `${km >= 10 ? Math.round(km) : km.toFixed(1)} 公里`;
};

type RestaurantWithDistance = Restaurant & { distance?: number };

function FoodPageContent() {
    const copyToClipboard = (e: React.MouseEvent, text: string, label: string) => {
        e.stopPropagation();
        if (!text) return;
        navigator.clipboard
            .writeText(text)
            .then(() => toast.success(`${label} 已复制`))
            .catch(() => toast.error('复制失败'));
    };
    const ELEME_FLASH_URL =
        'https://tb.ele.me/app/ele-agent-frontend.marketing/city-pointsmall/ca/k3mN8qR2wX9vL5pE?type=taobao&code=4729476';
    const router = useRouter();
    const searchParams = useSearchParams();

    // 从 URL 初始化状态
    const categoryParam = searchParams.get('category');
    const locationParam = searchParams.get('location');
    const initialLocationTag =
        locationParam && locationTagPresets.includes(locationParam) ? locationParam : '全部位置';

    const [selectedCategory, setSelectedCategory] = useState(categoryParam || '全部');
    const [selectedLocationTag, setSelectedLocationTag] = useState(initialLocationTag);
    const initialPage = Number(searchParams.get('page')) || 1;
    const [currentPage, setCurrentPage] = useState(initialPage);
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [searchKeyword, setSearchKeyword] = useState(searchParams.get('q') || ''); // 搜索关键词（实际生效的）
    const [searchInput, setSearchInput] = useState(searchParams.get('q') || ''); // 搜索输入框的值（用于防抖）
    const [searchData, setSearchData] = useState<RestaurantSearchItem[]>([]); // 搜索索引数据（轻量级）
    const [searchDataLoading, setSearchDataLoading] = useState(true);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [distanceSortEnabled, setDistanceSortEnabled] = useState(false);
    const [isRequestingLocation, setIsRequestingLocation] = useState(false);
    const itemsPerPage = 10;

    const locationTagOptions = useMemo(() => ['全部位置', ...locationTagPresets], []);

    const processedRestaurants = useMemo<RestaurantWithDistance[]>(() => {
        if (restaurants.length === 0) {
            return [];
        }

        const listWithDistance = restaurants.map((restaurant) => {
            let distanceValue = restaurant.distance;

            if (
                userLocation &&
                typeof restaurant.latitude === 'number' &&
                typeof restaurant.longitude === 'number'
            ) {
                distanceValue = calculateDistance(
                    userLocation.lat,
                    userLocation.lng,
                    restaurant.latitude,
                    restaurant.longitude
                );
            }

            return {
                ...restaurant,
                distance: distanceValue,
            };
        });

        if (distanceSortEnabled && userLocation) {
            return [...listWithDistance].sort((a, b) => {
                const distanceA = a.distance ?? Number.POSITIVE_INFINITY;
                const distanceB = b.distance ?? Number.POSITIVE_INFINITY;
                return distanceA - distanceB;
            });
        }

        return listWithDistance;
    }, [restaurants, userLocation, distanceSortEnabled]);

    // 使用ref跟踪上一次的分类,用于检测分类是否变化
    const prevCategoryRef = useRef(selectedCategory);
    const prevLocationRef = useRef(selectedLocationTag);
    const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null); // 防抖定时器
    const prevSearchInputRef = useRef(searchInput); // 跟踪上一次的搜索输入

    // 更新 URL 参数的辅助函数
    const updateURL = useCallback(
        (updates: { category?: string; page?: number; q?: string; location?: string }) => {
            const params = new URLSearchParams(searchParams.toString());

            if (updates.category !== undefined) {
                if (updates.category === '全部') {
                    params.delete('category');
                } else {
                    params.set('category', updates.category);
                }
            }

            if (updates.page !== undefined) {
                if (updates.page === 1) {
                    params.delete('page');
                } else {
                    params.set('page', updates.page.toString());
                }
            }

            if (updates.q !== undefined) {
                if (updates.q === '') {
                    params.delete('q');
                } else {
                    params.set('q', updates.q);
                }
            }

            if (updates.location !== undefined) {
                if (updates.location === '全部位置') {
                    params.delete('location');
                } else {
                    params.set('location', updates.location);
                }
            }

            const newURL = params.toString() ? `?${params.toString()}` : '/food';
            router.replace(newURL, { scroll: false });
        },
        [router, searchParams]
    );

    // 首次加载：获取搜索索引数据（仅用于拼音搜索）
    useEffect(() => {
        const loadSearchData = async () => {
            setSearchDataLoading(true);
            try {
                const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api';
                const response = await fetch(`${API_BASE_URL}/restaurants/search-data`, {
                    cache: 'no-store',
                });
                const result = await response.json();

                if (result.status === 'success' && result.data?.restaurants) {
                    const searchItems = result.data.restaurants as RestaurantSearchItem[];
                    setSearchData(searchItems);
                    setCachedSearchData(searchItems); // 缓存到本地
                }
            } catch (error) {
                console.error('加载搜索数据失败:', error);
                // 降级：使用本地缓存
                const cached = getCachedSearchData();
                if (cached) {
                    setSearchData(cached);
                }
            } finally {
                setSearchDataLoading(false);
            }
        };

        loadSearchData();
    }, []);

    // 加载餐厅数据
    useEffect(() => {
        // 等待搜索数据加载完成
        if (searchDataLoading) {
            return;
        }

        // 检测分类是否变化
        const categoryChanged = prevCategoryRef.current !== selectedCategory;
        const locationChanged = prevLocationRef.current !== selectedLocationTag;

        // 如果分类或位置标签变化且当前页不是第1页,先不加载数据,等待页码重置
        if ((categoryChanged || locationChanged) && currentPage !== 1) {
            prevCategoryRef.current = selectedCategory;
            prevLocationRef.current = selectedLocationTag;
            setCurrentPage(1); // 重置页码,会触发下一次useEffect
            return;
        }

        // 更新ref
        prevCategoryRef.current = selectedCategory;
        prevLocationRef.current = selectedLocationTag;

        let cancelled = false;

        const loadRestaurants = async () => {
            setLoading(true);
            try {
                const params: any = {
                    page: currentPage,
                    limit: itemsPerPage,
                };

                if (selectedLocationTag !== '全部位置') {
                    params.tags = selectedLocationTag;
                }

                let response;

                // 混合搜索策略：有搜索词时使用前端拼音匹配 + 后端获取数据
                if (searchKeyword.trim()) {
                    // 1. 前端拼音搜索，获取匹配的 ID 列表
                    const matchedIds = searchRestaurants(searchKeyword, searchData);

                    if (matchedIds.length === 0) {
                        // 无匹配结果
                        if (!cancelled) {
                            setRestaurants([]);
                            setTotal(0);
                            setLoading(false);
                        }
                        return;
                    }

                    // 2. 按分类和位置标签过滤
                    const foodTypes = Object.values(categoryToTypeMap);
                    let filteredItems = searchData.filter((item) => matchedIds.includes(item.id));

                    if (selectedCategory !== '全部') {
                        const typeValue = categoryToTypeMap[selectedCategory] || selectedCategory;
                        filteredItems = filteredItems.filter((item) => item.type === typeValue);
                    } else {
                        filteredItems = filteredItems.filter((item) =>
                            foodTypes.includes(item.type)
                        );
                    }

                    if (selectedLocationTag !== '全部位置') {
                        filteredItems = filteredItems.filter((item) =>
                            (item.tags || []).includes(selectedLocationTag)
                        );
                    }

                    const filteredIds = filteredItems.map((item) => item.id);

                    // 3. 分页处理
                    const startIndex = (currentPage - 1) * itemsPerPage;
                    const endIndex = startIndex + itemsPerPage;
                    const paginatedIds = filteredIds.slice(startIndex, endIndex);

                    // 4. 根据 ID 从后端获取完整数据
                    if (paginatedIds.length > 0) {
                        response = await fetchRestaurants('', { ids: paginatedIds.join(',') });

                        if (!cancelled && response.status === 'success' && response.data) {
                            // 按搜索结果顺序排序
                            const restaurantsMap = new Map(
                                (response.data.restaurants || []).map((r: Restaurant) => [r.id, r])
                            );
                            const orderedRestaurants = paginatedIds
                                .map((id) => restaurantsMap.get(id))
                                .filter(Boolean) as Restaurant[];

                            setRestaurants(orderedRestaurants);
                            setTotal(filteredIds.length);
                        }
                    } else {
                        if (!cancelled) {
                            setRestaurants([]);
                            setTotal(filteredIds.length);
                        }
                    }
                } else {
                    // 无搜索：直接从后端获取列表
                    if (selectedCategory !== '全部') {
                        params.type = categoryToTypeMap[selectedCategory] || selectedCategory;
                    } else {
                        const foodTypes = Object.values(categoryToTypeMap);
                        params.types = foodTypes.join(',');
                    }

                    response = await fetchRestaurants('', params);

                    if (!cancelled) {
                        if (response.status === 'success' && response.data) {
                            setRestaurants(response.data.restaurants || []);
                            setTotal(response.data.pagination?.total || 0);
                        } else {
                            setRestaurants([]);
                            setTotal(0);
                        }
                    }
                }
            } catch (error) {
                if (!cancelled) {
                    console.error('加载餐厅数据失败:', error);
                    setRestaurants([]);
                    setTotal(0);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadRestaurants();

        return () => {
            cancelled = true;
        };
    }, [
        currentPage,
        selectedCategory,
        selectedLocationTag,
        searchKeyword,
        itemsPerPage,
        searchData,
        searchDataLoading,
    ]);

    // 搜索防抖处理 - 只在 searchInput 真正改变时触发
    useEffect(() => {
        // 检查 searchInput 是否真的改变了
        if (prevSearchInputRef.current === searchInput) {
            return; // 没有改变，不做任何事
        }

        // 更新 ref
        prevSearchInputRef.current = searchInput;

        // 清除之前的定时器
        if (searchTimeoutRef.current) {
            clearTimeout(searchTimeoutRef.current);
        }

        // 设置新的定时器（300ms防抖）
        searchTimeoutRef.current = setTimeout(() => {
            setSearchKeyword(searchInput);
            setCurrentPage(1);
            updateURL({ q: searchInput, page: 1 });
        }, 300);

        // 清理函数
        return () => {
            if (searchTimeoutRef.current) {
                clearTimeout(searchTimeoutRef.current);
            }
        };
    }, [searchInput, updateURL]); // 依赖保持不变，但通过 ref 检查避免不必要的执行

    // 切换分类处理函数
    const handleCategoryChange = (category: string) => {
        if (category !== selectedCategory) {
            setSelectedCategory(category);
            setCurrentPage(1);
            updateURL({ category, page: 1 });
        }
    };

    const handleLocationTagChange = (tag: string) => {
        if (tag !== selectedLocationTag) {
            setSelectedLocationTag(tag);
            setCurrentPage(1);
            updateURL({ location: tag, page: 1 });
        }
    };

    // 处理搜索输入变化
    const handleSearchChange = (value: string) => {
        setSearchInput(value);
    };

    // 清空搜索
    const handleClearSearch = () => {
        setSearchInput('');
        setSearchKeyword('');
        updateURL({ q: '' });
    };

    const totalPages = Math.ceil(total / itemsPerPage);

    const renderStars = (rating: number) => {
        return Array.from({ length: 5 }, (_, index) => (
            <Star
                key={index}
                size={14}
                className={
                    index < Math.floor(rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
                }
            />
        ));
    };

    const handleDistanceSortToggle = useCallback(() => {
        if (distanceSortEnabled) {
            setDistanceSortEnabled(false);
            return;
        }

        if (userLocation) {
            setDistanceSortEnabled(true);
            return;
        }

        if (typeof window === 'undefined' || !('geolocation' in navigator)) {
            toast.error('当前浏览器不支持定位');
            return;
        }

        setIsRequestingLocation(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setUserLocation({
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                });
                setDistanceSortEnabled(true);
                setIsRequestingLocation(false);
                toast.success('已获取当前位置');
            },
            (error) => {
                setIsRequestingLocation(false);
                if (error.code === error.PERMISSION_DENIED) {
                    toast.error('定位权限被拒绝，请在浏览器设置中允许访问位置');
                } else if (error.code === error.POSITION_UNAVAILABLE) {
                    toast.error('无法获取当前位置，请稍后重试');
                } else if (error.code === error.TIMEOUT) {
                    toast.error('定位超时，请稍后重试');
                } else {
                    toast.error(`定位失败：${error.message || '未知错误'}`);
                }
            },
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 600000,
            }
        );
    }, [distanceSortEnabled, userLocation]);

    return (
        <>
            <section className="w-full py-2">
                <div className="text-center mb-3">
                    <h2 className="text-xl font-bold mb-2">校园美食</h2>
                    <p className="text-sm text-default-600">发现湖大周边美味</p>
                </div>

                {/* 搜索框 */}
                <div className="mb-3">
                    <Input
                        placeholder="搜索餐厅名称、位置、地址..."
                        value={searchInput}
                        onValueChange={handleSearchChange}
                        onClear={handleClearSearch}
                        isClearable
                        startContent={<Search size={18} className="text-default-400" />}
                        size="sm"
                        variant="bordered"
                        classNames={{
                            input: 'text-sm',
                            inputWrapper: 'h-10',
                        }}
                    />
                </div>

                {/* 分类筛选 */}
                <div className="flex flex-wrap gap-2 mb-4">
                    {categories.map((category) => (
                        <Chip
                            key={category}
                            variant={selectedCategory === category ? 'solid' : 'flat'}
                            color={selectedCategory === category ? 'primary' : 'default'}
                            size="sm"
                            onClick={() => handleCategoryChange(category)}
                            className="cursor-pointer"
                        >
                            {category}
                        </Chip>
                    ))}
                </div>

                {/* 位置筛选 & 距离排序 */}
                <div className="mb-4">
                    <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs text-default-500">按位置</span>
                        <Button
                            size="sm"
                            variant={distanceSortEnabled ? 'solid' : 'flat'}
                            color="primary"
                            startContent={<Navigation2 size={14} />}
                            onPress={handleDistanceSortToggle}
                            isLoading={isRequestingLocation}
                        >
                            {distanceSortEnabled ? '按距离排序（已启用）' : '按距离排序'}
                        </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {locationTagOptions.map((tag) => (
                            <Chip
                                key={tag}
                                variant={selectedLocationTag === tag ? 'solid' : 'flat'}
                                color={selectedLocationTag === tag ? 'primary' : 'default'}
                                size="sm"
                                onClick={() => handleLocationTagChange(tag)}
                                className="cursor-pointer"
                            >
                                {tag}
                            </Chip>
                        ))}
                    </div>
                </div>

                {/* 校园食堂快捷链接 */}
                {selectedCategory === '校园食堂' && (
                    <div className="mb-3">
                        <Card className="bg-orange-50 border border-orange-100">
                            <CardBody className="flex items-center justify-between p-3">
                                <div className="flex items-center gap-3">
                                    <Image
                                        src="/taobao.webp"
                                        alt="淘宝闪购"
                                        width={24}
                                        height={24}
                                        className="w-6 h-6 rounded"
                                    />
                                    <div>
                                        <p className="text-sm font-medium text-orange-800">
                                            校园食堂 · 淘宝闪购
                                        </p>
                                        <p className="text-xs text-orange-700/80">
                                            快速跳转外卖闪购专区
                                        </p>
                                    </div>
                                </div>
                                <Button
                                    as={'a' as any}
                                    href={ELEME_FLASH_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    color="warning"
                                    size="sm"
                                >
                                    前往下单
                                </Button>
                            </CardBody>
                        </Card>
                    </div>
                )}

                {/* 商户统计信息 */}
                {!loading && (
                    <div className="flex justify-between items-center mb-3 text-sm text-default-500">
                        <span>
                            {searchKeyword.trim()
                                ? `搜索到 ${total} 家餐厅`
                                : `找到 ${total} 家餐厅`}
                            {searchKeyword.trim() && (
                                <span className="ml-2 text-primary">"{searchKeyword}"</span>
                            )}
                        </span>
                        <span>
                            第 {currentPage}/{totalPages} 页
                        </span>
                    </div>
                )}

                {/* 餐厅列表 */}
                <div className="space-y-3">
                    {loading ? (
                        <div className="text-center py-8">
                            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                            <p className="text-default-500">加载中...</p>
                        </div>
                    ) : processedRestaurants.length === 0 ? (
                        <div className="text-center py-8 text-default-500">暂无餐厅数据</div>
                    ) : (
                        processedRestaurants.map((restaurant) => (
                            <Card
                                key={restaurant.id}
                                className="w-full"
                                isPressable
                                onPress={() => router.push(`/food/${restaurant.id}`)}
                            >
                                <CardBody className="p-3">
                                    <div className="flex gap-3">
                                        {/* 餐厅图片 */}
                                        <div className="flex-shrink-0">
                                            <div className="w-20 h-20 bg-default-200 rounded-lg flex items-center justify-center overflow-hidden">
                                                {restaurant.cover ? (
                                                    <ImageViewer
                                                        src={restaurant.cover}
                                                        alt={restaurant.name}
                                                        thumbnailClassName="w-20 h-20 rounded-lg"
                                                        className="w-full h-full object-cover"
                                                    />
                                                ) : (
                                                    <span className="text-xs text-default-500">
                                                        图片
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {/* 餐厅信息 */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-start justify-between mb-1">
                                                <h3 className="font-semibold text-sm truncate">
                                                    {restaurant.name}
                                                </h3>
                                                <div className="flex items-center gap-1 text-orange-500">
                                                    <span className="text-sm font-medium">
                                                        {restaurant.rating}
                                                    </span>
                                                    <div className="flex">
                                                        {renderStars(restaurant.rating)}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 mb-1">
                                                <Chip size="sm" variant="flat" color="primary">
                                                    {RestaurantTypeLabels[
                                                        restaurant.type as keyof typeof RestaurantTypeLabels
                                                    ] || restaurant.type}
                                                </Chip>
                                                {restaurant.openTime &&
                                                    !restaurant.openTime.includes(
                                                        '营业时间请咨询'
                                                    ) && (
                                                        <span className="text-xs text-green-600 font-medium">
                                                            营业时间：{restaurant.openTime}
                                                        </span>
                                                    )}
                                                {restaurant.distance !== undefined && (
                                                    <span className="inline-flex items-center gap-1 text-xs text-primary-600 font-medium">
                                                        <Navigation size={12} />
                                                        {formatDistanceValue(restaurant.distance)}
                                                    </span>
                                                )}
                                            </div>

                                            {(restaurant.locationDescription?.trim() ||
                                                restaurant.phone?.trim() ||
                                                restaurant.qq?.trim() ||
                                                restaurant.wechat?.trim()) && (
                                                <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-default-500 mb-2">
                                                    {restaurant.locationDescription?.trim() &&
                                                        !restaurant.locationDescription.includes(
                                                            '位置不详'
                                                        ) &&
                                                        !restaurant.locationDescription.includes(
                                                            '不知道'
                                                        ) && (
                                                            <span className="inline-flex items-center min-w-0">
                                                                <MapPin
                                                                    size={12}
                                                                    className="mr-1"
                                                                />
                                                                <span className="truncate">
                                                                    {restaurant.locationDescription}
                                                                </span>
                                                            </span>
                                                        )}
                                                    {restaurant.phone?.trim() && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) =>
                                                                copyToClipboard(
                                                                    e,
                                                                    restaurant.phone!,
                                                                    '电话'
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 cursor-pointer hover:underline decoration-dotted underline-offset-2"
                                                            title="点击复制电话"
                                                        >
                                                            <Copy size={12} /> 电话：
                                                            {restaurant.phone}
                                                        </button>
                                                    )}
                                                    {restaurant.qq?.trim() && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) =>
                                                                copyToClipboard(
                                                                    e,
                                                                    restaurant.qq!,
                                                                    'QQ'
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 cursor-pointer hover:underline decoration-dotted underline-offset-2"
                                                            title="点击复制QQ"
                                                        >
                                                            <Copy size={12} /> QQ：{restaurant.qq}
                                                        </button>
                                                    )}
                                                    {restaurant.wechat?.trim() && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) =>
                                                                copyToClipboard(
                                                                    e,
                                                                    restaurant.wechat!,
                                                                    '微信'
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 cursor-pointer hover:underline decoration-dotted underline-offset-2"
                                                            title="点击复制微信"
                                                        >
                                                            <Copy size={12} /> 微信：
                                                            {restaurant.wechat}
                                                        </button>
                                                    )}
                                                </div>
                                            )}

                                            <p className="text-xs text-default-600 line-clamp-2 mb-2">
                                                {restaurant.description}
                                            </p>

                                            <div className="flex flex-wrap gap-1">
                                                {restaurant.blackCardAccepted && (
                                                    <span className="text-xs px-2 py-1 bg-gradient-to-r from-gray-800 to-gray-600 text-white rounded font-medium">
                                                        黑卡可用
                                                    </span>
                                                )}
                                                {restaurant.tags.length > 0 &&
                                                    restaurant.tags
                                                        .slice(0, 3)
                                                        .map((tag, index) => (
                                                            <span
                                                                key={index}
                                                                className="text-xs px-2 py-1 bg-default-100 rounded text-default-600"
                                                            >
                                                                {tag}
                                                            </span>
                                                        ))}
                                            </div>
                                        </div>
                                    </div>
                                </CardBody>
                            </Card>
                        ))
                    )}
                </div>

                {/* 分页组件 */}
                {totalPages > 1 && (
                    <div className="flex justify-center mt-6 mb-4">
                        <Pagination
                            isCompact
                            showControls
                            total={totalPages}
                            page={currentPage}
                            onChange={(page) => {
                                setCurrentPage(page);
                                updateURL({ page });
                            }}
                            color="primary"
                            size="sm"
                        />
                    </div>
                )}
            </section>
        </>
    );
}

export default function FoodPage() {
    return (
        <Suspense
            fallback={
                <div className="text-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                    <p className="text-default-500">加载中...</p>
                </div>
            }
        >
            <FoodPageContent />
        </Suspense>
    );
}
