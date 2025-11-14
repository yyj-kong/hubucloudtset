'use client';

import React, { useEffect, useRef } from 'react';

import { loadAMap } from '@/lib/amap-loader';

export interface ClusterPoint {
    id?: string | number;
    lng: number;
    lat: number;
    title?: string;
    iconUrl?: string;
    iconSize?: [number, number];
    extData?: Record<string, any>;
}

export interface MapClusterProps {
    points: ClusterPoint[];
    /** 使用 Tailwind 类控制高度，例如 h-[420px] */
    heightClass?: string;
    center?: { lng: number; lat: number };
    zoom?: number;
    fitView?: boolean;
    gridSize?: number; // 聚合网格像素
    minClusterSize?: number; // 最小聚合数量
    maxZoom?: number; // 超过该级别不再聚合
    onMarkerClick?: (point: ClusterPoint) => void;
}

/**
 * AMap 聚合地图组件
 * - 基于 AMap.MarkerClusterer 实现
 * - 点位变更会自动重建聚合层
 */
export default function MapCluster({
    points,
    heightClass = 'h-[420px]',
    center,
    zoom = 14,
    fitView = true,
    gridSize = 80,
    minClusterSize = 2,
    maxZoom = 18,
    onMarkerClick,
}: MapClusterProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<any>(null);
    const clusterRef = useRef<any>(null);
    const markersRef = useRef<any[]>([]);

    useEffect(() => {
        let disposed = false;
        (async () => {
            const AMap = await loadAMap();
            if (!AMap || !containerRef.current || disposed) return;

            // 如果已存在地图，先销毁
            if (mapRef.current) {
                try {
                    if (clusterRef.current) {
                        clusterRef.current.setMap(null);
                        clusterRef.current = null;
                    }
                    markersRef.current.forEach((m) => m.setMap(null));
                    markersRef.current = [];
                    mapRef.current.destroy();
                } catch {}
                mapRef.current = null;
            }

            // 构建基础底图（默认为栅格 TileLayer）
            const initCenter = center ||
                (points.find((p) => isFinite(p.lng) && isFinite(p.lat)) && {
                    lng: points[0].lng,
                    lat: points[0].lat,
                }) || { lng: 114.584079, lat: 30.646733 };

            const map = new AMap.Map(containerRef.current, {
                zoom,
                center: [initCenter.lng, initCenter.lat],
                viewMode: '2D',
                animateEnable: true,
                jogEnable: true,
                dragEnable: true,
                zoomEnable: true,
                doubleClickZoom: true,
                keyboardEnable: false,
                layers: [new AMap.TileLayer()],
            });
            mapRef.current = map;

            // 创建标记
            const ms = points
                .filter((p) => isFinite(p.lng) && isFinite(p.lat))
                .map((p) => {
                    let icon: any | undefined;
                    if (p.iconUrl) {
                        const size = p.iconSize || [24, 24];
                        icon = new AMap.Icon({
                            image: p.iconUrl,
                            size: new AMap.Size(size[0], size[1]),
                        });
                    }
                    const marker = new AMap.Marker({
                        position: [p.lng, p.lat],
                        title: p.title,
                        icon,
                        extData: p.extData || p,
                        offset: new AMap.Pixel(0, 0),
                    });
                    if (onMarkerClick) {
                        marker.on('click', () => onMarkerClick(p));
                    }
                    return marker;
                });
            markersRef.current = ms;

            // 加载聚合插件并创建聚合层
            AMap.plugin(['AMap.MarkerClusterer'], () => {
                if (disposed) return;
                const cluster = new AMap.MarkerClusterer(map, ms, {
                    gridSize,
                    minClusterSize,
                    maxZoom,
                    zoomOnClick: true,
                });
                clusterRef.current = cluster;

                if (fitView && ms.length > 0) {
                    map.setFitView(ms);
                }
            });
        })();

        return () => {
            disposed = true;
            try {
                if (clusterRef.current) {
                    clusterRef.current.setMap(null);
                    clusterRef.current = null;
                }
                markersRef.current.forEach((m) => m.setMap(null));
                markersRef.current = [];
                if (mapRef.current) {
                    mapRef.current.destroy();
                    mapRef.current = null;
                }
            } catch {}
        };
        // 仅在 points/center/zoom 等变更时重建
    }, [
        JSON.stringify(points),
        center?.lng,
        center?.lat,
        zoom,
        gridSize,
        minClusterSize,
        maxZoom,
        fitView,
        onMarkerClick,
    ]);

    return (
        <div
            ref={containerRef}
            className={`map-cluster rounded-lg overflow-hidden border border-default-200 w-full ${heightClass}`}
        />
    );
}
