'use client';

import dynamic from 'next/dynamic';
import React from 'react';

const DynamicMapPicker = dynamic(() => import('./map-picker-inner'), {
    ssr: false,
    loading: () => (
        <div className="h-64 w-full rounded-lg bg-default-100 flex items-center justify-center text-sm text-default-500">
            地图加载中...
        </div>
    ),
});

export interface MapPickerProps {
    value?: { lat: number; lng: number } | null;
    onChange?: (pos: { lat: number; lng: number }) => void;
    center?: { lat: number; lng: number };
    zoom?: number;
    height?: number | string;
    instanceKey?: string | number;
}

export default function MapPicker(props: MapPickerProps) {
    return <DynamicMapPicker {...props} />;
}
