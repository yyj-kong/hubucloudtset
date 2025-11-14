'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';

import './map-shared.css';
import { loadAMap } from '@/lib/amap-loader';
const VECTOR_MODE = (process.env.NEXT_PUBLIC_AMAP_VECTOR_MODE || 'raster').toString().toLowerCase();

export interface MapPreviewInnerProps {
    position: { lat: number; lng: number };
    height?: number | string;
    zoom?: number;
    instanceKey?: string | number;
}

export default function MapPreviewInner({
    position,
    height = 200,
    zoom = 16,
    instanceKey,
}: MapPreviewInnerProps) {
    const wrapperRef = useRef<HTMLDivElement | null>(null);
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<any | null>(null);
    const markerRef = useRef<any | null>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted || !containerRef.current) {
            return;
        }

        let disposed = false;
        (async () => {
            const AMap = await loadAMap();
            if (!AMap) {
                return;
            }
            if (!containerRef.current || disposed) return;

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
                    keyboardEnable: false,
                    dragEnable: false,
                    scrollWheel: false,
                    doubleClickZoom: false,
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
                        keyboardEnable: false,
                        dragEnable: false,
                        scrollWheel: false,
                        doubleClickZoom: false,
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
                draggable: false,
            });
            map.add(marker);

            mapRef.current = map;
            markerRef.current = marker;

            return () => {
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

    const resolvedHeight = useMemo(() => {
        if (typeof height === 'number') {
            return `${height}px`;
        }
        return height || '200px';
    }, [height]);

    useEffect(() => {
        if (wrapperRef.current) {
            wrapperRef.current.style.setProperty('--map-height', resolvedHeight);
        }
        if (mapRef.current) {
            setTimeout(() => {
                try {
                    mapRef.current?.resize();
                } catch {}
            }, 0);
        }
    }, [resolvedHeight]);

    useEffect(() => {
        if (mapRef.current && markerRef.current) {
            try {
                markerRef.current.setPosition([position.lng, position.lat]);
                mapRef.current.setCenter([position.lng, position.lat]);
            } catch {}
        }
    }, [position.lat, position.lng]);

    return React.createElement(
        'div',
        {
            ref: wrapperRef,
            className:
                'map-container map-container-preview overflow-hidden rounded-lg border border-divider',
        },
        React.createElement('div', { ref: containerRef, className: 'map-container-inner' })
    );
}
