'use client';

import dynamic from 'next/dynamic';
import React from 'react';

const DynamicMapPreview = dynamic(() => import('./map-preview-inner'), {
    ssr: false,
    loading: () => (
        <div className="h-48 w-full rounded-lg bg-default-100 flex items-center justify-center text-sm text-default-500">
            地图加载中...
        </div>
    ),
});

export interface MapPreviewProps {
    position: { lat: number; lng: number };
    height?: number | string;
    zoom?: number;
    instanceKey?: string | number;
}

export default function MapPreview(props: MapPreviewProps) {
    return <DynamicMapPreview {...props} />;
}
