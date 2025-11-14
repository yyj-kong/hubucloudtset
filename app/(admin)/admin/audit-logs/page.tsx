'use client';

import { useState, useEffect } from 'react';
import { Input, Chip } from '@heroui/react';
import { Search, Clock } from 'lucide-react';
import { toast } from 'sonner';

import { adminService } from '@/services/admin';
import { PracticalDataTable } from '@/components/common/practical-data-table';
import { AdminGuard } from '@/components/common/admin-guard';
import AdminLayout from '@/components/layouts/admin-layout';
import { useAdmin } from '@/hooks/use-admin';

export default function AuditLogsPage() {
    return (
        <AdminGuard>
            <AuditLogsPageWithLayout />
        </AdminGuard>
    );
}

function AuditLogsPageWithLayout() {
    const { user, adminStats, logout } = useAdmin();

    return (
        <AdminLayout user={user || undefined} adminStats={adminStats} onLogout={logout}>
            <AuditLogsContent />
        </AdminLayout>
    );
}

function AuditLogsContent() {
    const [logs, setLogs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');

    useEffect(() => {
        fetchLogs();
    }, []);

    const fetchLogs = async () => {
        setLoading(true);
        try {
            const params: any = {
                limit: 100,
                offset: 0,
            };

            if (search) {
                params.action = search;
            }

            const response = await adminService.getAuditLogs(params);
            if (response.status === 'success' && response.data) {
                setLogs(response.data.logs || []);
                setTotal(response.data.total || 0);
            } else {
                console.error('获取审计日志失败:', response);
            }
        } catch (error) {
            toast.error('获取审计日志失败');
        } finally {
            setLoading(false);
        }
    };

    const formatDateTime = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });
    };

    const getActionColor = (action: string) => {
        if (action.includes('删除')) return 'danger';
        if (action.includes('创建') || action.includes('添加')) return 'success';
        if (action.includes('更新') || action.includes('修改')) return 'warning';
        return 'default';
    };

    const columns = [
        {
            key: 'createdAt',
            label: '时间',
            render: (log: any) => (
                <div className="flex items-center gap-2 text-sm">
                    <Clock className="w-4 h-4 text-default-400" />
                    {formatDateTime(log.createdAt)}
                </div>
            ),
        },
        {
            key: 'operator',
            label: '操作人',
            render: (log: any) => (
                <div className="flex flex-col">
                    <span className="font-medium">{log.operator.name}</span>
                    <span className="text-xs text-default-500">{log.operator.user}</span>
                </div>
            ),
        },
        {
            key: 'action',
            label: '操作类型',
            render: (log: any) => (
                <Chip color={getActionColor(log.action)} size="sm" variant="flat">
                    {log.action}
                </Chip>
            ),
        },
        {
            key: 'target',
            label: '目标对象',
            render: (log: any) => (
                <div className="flex flex-col">
                    {log.targetName && <span className="font-medium">{log.targetName}</span>}
                    {log.targetId && (
                        <span className="text-xs text-default-500 font-mono">
                            {log.targetId.substring(0, 8)}...
                        </span>
                    )}
                </div>
            ),
        },
        {
            key: 'details',
            label: '详细信息',
            render: (log: any) => (
                <span className="text-sm text-default-600">{log.details || '-'}</span>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">审计日志</h1>
                    <p className="text-sm text-default-500 mt-1">共 {total} 条记录</p>
                </div>
            </div>

            {/* 搜索区域 */}
            <div className="flex gap-4">
                <Input
                    placeholder="搜索操作类型"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                            fetchLogs();
                        }
                    }}
                    startContent={<Search className="w-4 h-4" />}
                    className="max-w-md"
                />
            </div>

            {/* 日志列表 */}
            <PracticalDataTable title="审计日志" columns={columns} data={logs} loading={loading} />
        </div>
    );
}
