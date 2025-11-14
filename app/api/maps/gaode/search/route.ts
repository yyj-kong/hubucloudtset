import crypto from 'crypto';

import { NextResponse } from 'next/server';

const GAODE_PLACE_API = 'https://restapi.amap.com/v3/place/text';
const ALLOWED_QUERY_KEYS = new Set([
    'types',
    'city',
    'citylimit',
    'children',
    'offset',
    'page',
    'extensions',
    'location',
    'radius',
    'sortrule',
]);

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function buildSignedQuery(params: URLSearchParams, key: string, securityKey?: string) {
    const queryEntries: Array<[string, string]> = [['key', key]];

    const keywords = params.get('keywords');
    if (!keywords) {
        throw new Error('缺少搜索关键词');
    }
    queryEntries.push(['keywords', keywords]);

    ALLOWED_QUERY_KEYS.forEach((queryKey) => {
        const value = params.get(queryKey);
        if (value) {
            queryEntries.push([queryKey, value]);
        }
    });

    const sorted = queryEntries.sort((a, b) => a[0].localeCompare(b[0]));
    const encodedQuery = sorted.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');

    if (!securityKey) {
        return encodedQuery;
    }

    const rawQuery = sorted.map(([k, v]) => `${k}=${v}`).join('&');
    const signatureSource = `/v3/place/text?${rawQuery}${securityKey}`;
    const sig = crypto.createHash('md5').update(signatureSource).digest('hex');
    return `${encodedQuery}&sig=${sig}`;
}

export async function GET(request: Request) {
    const searchParams = new URL(request.url).searchParams;
    const webServiceKey = process.env.AMAP_REST_KEY;
    const securityKey = process.env.AMAP_REST_SECRET;

    if (!webServiceKey) {
        return NextResponse.json(
            {
                status: '0',
                info: '高德 Web 服务 Key 未配置',
                message:
                    '请在环境变量中设置 AMAP_REST_KEY（必要）以及 AMAP_REST_SECRET（如启用安全密钥）',
            },
            { status: 500 }
        );
    }

    try {
        const queryString = buildSignedQuery(searchParams, webServiceKey, securityKey);
        const url = `${GAODE_PLACE_API}?${queryString}`;
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
            // 避免缓存
            cache: 'no-store',
        });

        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(
                {
                    status: '0',
                    info: data?.info || '高德接口请求失败',
                    message: data?.info || response.statusText,
                },
                { status: response.status }
            );
        }

        return NextResponse.json(data);
    } catch (error) {
        const message = error instanceof Error ? error.message : '未知错误';
        return NextResponse.json(
            {
                status: '0',
                info: '高德地点搜索失败',
                message,
            },
            { status: 400 }
        );
    }
}
