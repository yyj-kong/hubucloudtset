'use client';
import React, {
    ChangeEvent,
    FormEvent,
    MouseEvent,
    TouchEvent,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';

import './map-shared.css';
import { loadAMap } from '@/lib/amap-loader';
const VECTOR_MODE = (process.env.NEXT_PUBLIC_AMAP_VECTOR_MODE || 'raster').toString().toLowerCase();

const AMAP_SEARCH_ENDPOINT = '/api/maps/gaode/search';

type GaodePoi = {
    id?: string;
    name: string;
    address?: string;
    location: string;
    pname?: string;
    cityname?: string;
    adname?: string;
    type?: string;
};

// AMap 类型提示通过自定义 d.ts 提供，运行时动态加载 SDK

export interface MapPickerInnerProps {
    value?: { lat: number; lng: number } | null;
    onChange?: (pos: { lat: number; lng: number }) => void;
    center?: { lat: number; lng: number };
    zoom?: number;
    height?: number | string;
    instanceKey?: string | number;
}

export default function MapPickerInner({
    value,
    onChange,
    center = { lat: 30.646733, lng: 114.584079 },
    zoom = 16,
    height = 260,
    instanceKey,
}: MapPickerInnerProps) {
    const [userPosition, setUserPosition] = useState<{ lat: number; lng: number } | null>(null);
    const [geoError, setGeoError] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<GaodePoi[]>([]);
    const [searchError, setSearchError] = useState<string | null>(null);
    const [searching, setSearching] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [shouldSyncUserPosition, setShouldSyncUserPosition] = useState(false);
    const userPositionSyncedRef = useRef(false);
    const position = useMemo(() => {
        if (value) {
            return value;
        }
        if (userPosition) {
            return userPosition;
        }
        return center;
    }, [value, userPosition, center]);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<any | null>(null);
    const markerRef = useRef<any | null>(null);

    const requestUserLocation = useCallback(
        (forceSelect = false) => {
            if (typeof window === 'undefined' || !navigator.geolocation) {
                setGeoError('当前浏览器不支持定位');
                return;
            }
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                    setUserPosition(next);
                    setGeoError(null);
                    const needSync = forceSelect || !value;
                    if (needSync) {
                        userPositionSyncedRef.current = false;
                        setShouldSyncUserPosition(true);
                    }
                },
                (err: GeolocationPositionError) => {
                    let message = err.message || '定位失败';
                    switch (err.code) {
                        case err.PERMISSION_DENIED:
                            message = '定位被用户拒绝';
                            break;
                        case err.POSITION_UNAVAILABLE:
                            message = '定位信息不可用';
                            break;
                        case err.TIMEOUT:
                            message = '定位请求超时';
                            break;
                        default:
                            break;
                    }
                    setGeoError(`${message}（需要 HTTPS 或允许浏览器定位权限）`);
                },
                {
                    enableHighAccuracy: true,
                    timeout: 10000,
                    maximumAge: 60000,
                }
            );
        },
        [value]
    );

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!value) {
            requestUserLocation();
        }
    }, [value, requestUserLocation]);

    // 创建或重建地图（AMap JS SDK v2）
    useEffect(() => {
        if (!mounted || !containerRef.current) {
            return;
        }

        let disposed = false;
        (async () => {
            const AMap = await loadAMap();
            if (!AMap) {
                // 未配置 key 或加载失败时降级：展示占位背景，不报错
                return;
            }
            if (!containerRef.current || disposed) return;

            // 销毁旧实例
            if (mapRef.current && typeof mapRef.current.destroy === 'function') {
                mapRef.current.destroy();
                mapRef.current = null;
                markerRef.current = null;
            }

            let map: any;

            const createRaster = () =>
                new AMap.Map(containerRef.current!, {
                    viewMode: '2D',
                    zoom,
                    center: [position.lng, position.lat],
                    resizeEnable: true,
                    animateEnable: true,
                    layers: [new AMap.TileLayer()],
                });

            const tryVectorWithFallback = () => {
                let vecMap: any;
                try {
                    vecMap = new AMap.Map(containerRef.current!, {
                        viewMode: '2D',
                        mapStyle: 'amap://styles/normal',
                        showBuildingBlock: false,
                        zoom,
                        center: [position.lng, position.lat],
                        resizeEnable: true,
                        animateEnable: true,
                    });
                } catch {
                    return createRaster();
                }
                let settled = false;
                const onComplete = () => {
                    settled = true;
                    vecMap.off('complete', onComplete);
                };
                vecMap.on('complete', onComplete);
                // 2.5s 内未完成，则回退到栅格
                setTimeout(() => {
                    if (!settled) {
                        try {
                            vecMap.destroy();
                        } catch {}
                        mapRef.current = null;
                        markerRef.current = null;
                        map = createRaster();
                        mapRef.current = map;
                    }
                }, 2500);
                return vecMap;
            };

            try {
                map = VECTOR_MODE === 'auto' ? tryVectorWithFallback() : createRaster();
                if (!map) map = createRaster();
            } catch {
                map = createRaster();
            }

            const marker = new AMap.Marker({
                position: [position.lng, position.lat],
                anchor: 'bottom-center',
                offset: new AMap.Pixel(0, 0),
                draggable: false,
            });
            map.add(marker);

            const handleClick = (ev: any) => {
                const lnglat = ev.lnglat as any;
                if (!lnglat) return;
                const lng = Number(lnglat.lng);
                const lat = Number(lnglat.lat);
                marker.setPosition([lng, lat]);
                onChange?.({ lat, lng });
                setSearchResults([]);
                setSearchError(null);
            };
            map.on('click', handleClick);

            mapRef.current = map;
            markerRef.current = marker;

            // 初次渲染后触发布局修正
            setTimeout(() => {
                try {
                    map?.resize();
                } catch {}
            }, 0);

            // 清理
            return () => {
                map.off('click', handleClick);
                try {
                    map?.destroy();
                } catch {}
                mapRef.current = null;
                markerRef.current = null;
            };
        })();

        return () => {
            disposed = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mounted, instanceKey, zoom]);

    // 外部传入坐标变化时更新标记和视角
    useEffect(() => {
        if (mapRef.current && markerRef.current) {
            try {
                markerRef.current.setPosition([position.lng, position.lat]);
                mapRef.current.setZoomAndCenter(zoom, [position.lng, position.lat]);
            } catch {}
        }
    }, [position.lat, position.lng, zoom]);

    useEffect(() => {
        if (userPosition && onChange && shouldSyncUserPosition && !userPositionSyncedRef.current) {
            onChange(userPosition);
            userPositionSyncedRef.current = true;
            setShouldSyncUserPosition(false);
        }
    }, [userPosition, onChange, shouldSyncUserPosition]);

    const resolvedHeight = useMemo(() => {
        if (typeof height === 'number') {
            return `${height}px`;
        }
        return height || '260px';
    }, [height]);

    useEffect(() => {
        if (wrapperRef.current) {
            wrapperRef.current.style.setProperty('--map-height', resolvedHeight);
        }
        if (mapRef.current) {
            // 容器尺寸更新后重新计算地图尺寸
            setTimeout(() => {
                try {
                    mapRef.current?.resize();
                } catch {}
            }, 0);
        }
    }, [resolvedHeight]);

    const handleSearchInput = useCallback((event: ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(event.target.value);
    }, []);

    const handleSearchSubmit = useCallback(
        async (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const trimmed = searchQuery.trim();
            if (!trimmed) {
                setSearchResults([]);
                setSearchError(null);
                return;
            }

            const params = new URLSearchParams({
                keywords: trimmed,
                offset: '10',
                page: '1',
                extensions: 'base',
            });

            const marker = markerRef.current;
            if (marker && typeof marker.getPosition === 'function') {
                const p = marker.getPosition();
                const lng = typeof p.getLng === 'function' ? p.getLng() : p.lng;
                const lat = typeof p.getLat === 'function' ? p.getLat() : p.lat;
                if (typeof lng === 'number' && typeof lat === 'number') {
                    params.set('location', `${lng},${lat}`);
                    params.set('sortrule', 'distance');
                }
            }

            setSearching(true);
            setSearchError(null);
            setSearchResults([]);

            try {
                const response = await fetch(`${AMAP_SEARCH_ENDPOINT}?${params.toString()}`, {
                    method: 'GET',
                    cache: 'no-store',
                });
                if (!response.ok) {
                    throw new Error(`请求失败 ${response.status}`);
                }
                const data: {
                    status?: string;
                    info?: string;
                    pois?: GaodePoi[];
                    message?: string;
                } = await response.json();
                if (data.status !== '1' || !Array.isArray(data.pois)) {
                    setSearchResults([]);
                    setSearchError(data.info || data.message || '未找到相关地点');
                    return;
                }

                const filtered = data.pois.filter(
                    (poi) => poi.location && poi.location.includes(',')
                );
                setSearchResults(filtered);
                if (!filtered.length) {
                    setSearchError('未找到相关地点');
                }
            } catch (error) {
                setSearchResults([]);
                setSearchError(error instanceof Error ? error.message : '搜索失败');
            } finally {
                setSearching(false);
            }
        },
        [searchQuery]
    );

    const handleSelectResult = useCallback(
        (poi: GaodePoi) => {
            const parts = poi.location.split(',').map((valuePart) => Number(valuePart));
            if (parts.length !== 2 || parts.some((part) => Number.isNaN(part))) {
                return;
            }

            const [lng, lat] = parts;

            if (markerRef.current) {
                try {
                    markerRef.current.setPosition([lng, lat]);
                } catch {}
            }

            if (mapRef.current) {
                try {
                    const nextZoom = mapRef.current.getZoom?.() ?? zoom;
                    mapRef.current.setZoomAndCenter(Math.max(nextZoom, 17), [lng, lat]);
                } catch {}
            }

            onChange?.({ lat, lng });
            setSearchResults([]);
            setSearchError(null);
            setSearchQuery(poi.name);
        },
        [onChange]
    );

    const handleLocateClick = useCallback(
        (event: MouseEvent<HTMLButtonElement>) => {
            event.preventDefault();
            requestUserLocation(true);
        },
        [requestUserLocation]
    );

    return React.createElement(
        'div',
        {
            ref: wrapperRef,
            className: 'map-container overflow-hidden rounded-lg border border-divider',
        },
        [
            React.createElement('div', {
                key: 'map',
                ref: containerRef,
                className: 'map-container-inner',
            }),
            React.createElement(
                'div',
                {
                    key: 'controls',
                    className: 'map-controls',
                    onMouseDown: (event: MouseEvent<HTMLDivElement>) => event.stopPropagation(),
                    onTouchStart: (event: TouchEvent<HTMLDivElement>) => event.stopPropagation(),
                },
                [
                    React.createElement(
                        'form',
                        {
                            key: 'form',
                            className: 'map-search-form',
                            onSubmit: handleSearchSubmit,
                        },
                        [
                            React.createElement('input', {
                                key: 'input',
                                className: 'map-search-input',
                                type: 'search',
                                placeholder: '搜索地点',
                                value: searchQuery,
                                onChange: handleSearchInput,
                                autoComplete: 'off',
                            }),
                            React.createElement(
                                'button',
                                {
                                    key: 'submit',
                                    type: 'submit',
                                    className: 'map-search-button',
                                    disabled: searching,
                                    title: '搜索地点',
                                },
                                searching ? '搜索中…' : '搜索'
                            ),
                            React.createElement(
                                'button',
                                {
                                    key: 'locate',
                                    type: 'button',
                                    className: 'map-locate-button',
                                    onClick: handleLocateClick,
                                    title: '定位到当前位置',
                                },
                                '定位'
                            ),
                        ]
                    ),
                    geoError
                        ? React.createElement(
                              'div',
                              {
                                  key: 'geo-error',
                                  className: 'map-search-status map-search-status-error',
                              },
                              geoError
                          )
                        : null,
                    searchError
                        ? React.createElement(
                              'div',
                              {
                                  key: 'search-error',
                                  className: 'map-search-status map-search-status-error',
                              },
                              searchError
                          )
                        : null,
                    searchResults.length
                        ? React.createElement(
                              'ul',
                              {
                                  key: 'results',
                                  className: 'map-search-results',
                              },
                              searchResults.map((poi) =>
                                  React.createElement(
                                      'li',
                                      {
                                          key: poi.id || `${poi.location}-${poi.name}`,
                                          className: 'map-search-item',
                                          onClick: () => handleSelectResult(poi),
                                      },
                                      [
                                          React.createElement(
                                              'div',
                                              {
                                                  key: 'name',
                                                  className: 'map-search-item-title',
                                              },
                                              poi.name
                                          ),
                                          React.createElement(
                                              'div',
                                              {
                                                  key: 'meta',
                                                  className: 'map-search-item-meta',
                                              },
                                              [
                                                  [poi.pname, poi.cityname, poi.adname]
                                                      .filter(Boolean)
                                                      .join(' '),
                                                  poi.address,
                                                  poi.type,
                                              ]
                                                  .filter(Boolean)
                                                  .join(' · ')
                                          ),
                                      ]
                                  )
                              )
                          )
                        : null,
                ]
            ),
        ]
    );
}
