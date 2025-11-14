'use client';

import type { FoodPasswordHistoryItem, Config, Prize, PrizeWinnerItem } from '@/types/config';
import type { Restaurant } from '@/types';
import type { Selection } from '@heroui/react';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Button,
    Card,
    CardBody,
    Divider,
    Input,
    Textarea,
    Modal,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    Select,
    SelectItem,
} from '@heroui/react';
import { KeyRound, RefreshCw, Save, Trophy, Users, Upload, Trash2 } from 'lucide-react';

import { AdminGuard } from '@/components/common/admin-guard';
import AdminLayout from '@/components/layouts/admin-layout';
import { useAdmin } from '@/hooks/use-admin';
import { PracticalDataTable } from '@/components/common/practical-data-table';
import { adminService } from '@/services/admin';

const getLocalDateInput = (date: Date = new Date()) => {
    const y = date.getFullYear();
    const m = `${date.getMonth() + 1}`.padStart(2, '0');
    const d = `${date.getDate()}`.padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const PRIZE_OPTION_LIMIT = 500;

const formatDateTime = (value?: string | null) => {
    if (!value) return '-';
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return value;
    return dt.toLocaleString('zh-CN', { hour12: false });
};

interface HistoryListResponse {
    list: FoodPasswordHistoryItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export default function FoodPasswordAdminPage() {
    return (
        <AdminGuard>
            <FoodPasswordAdminPageWithLayout />
        </AdminGuard>
    );
}

function FoodPasswordAdminPageWithLayout() {
    const { user, adminStats, logout } = useAdmin();

    return (
        <AdminLayout user={user || undefined} adminStats={adminStats} onLogout={logout}>
            <FoodPasswordAdmin />
        </AdminLayout>
    );
}

function FoodPasswordAdmin() {
    const [history, setHistory] = useState<FoodPasswordHistoryItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
    const [currentConfig, setCurrentConfig] = useState<Config | null>(null);

    const [form, setForm] = useState<{ password: string; description: string }>({
        password: '',
        description: '',
    });
    const [saving, setSaving] = useState(false);

    const [prizes, setPrizes] = useState<Prize[]>([]);
    const [prizesLoading, setPrizesLoading] = useState(false);
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [restaurantsLoading, setRestaurantsLoading] = useState(false);

    const fetchPrizes = useCallback(async () => {
        setPrizesLoading(true);
        try {
            const res = await adminService.listPrizes({ page: 1, limit: PRIZE_OPTION_LIMIT });
            if (res.status === 'success' && res.data) {
                const list = ((res.data as any).list || []) as Prize[];
                setPrizes(list);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setPrizesLoading(false);
        }
    }, []);

    const fetchRestaurants = useCallback(async () => {
        setRestaurantsLoading(true);
        try {
            const res = await adminService.getRestaurantList({ page: 1, limit: 200 });
            if (res.status === 'success' && res.data) {
                const { list } = res.data as { list: Restaurant[] };
                setRestaurants(list || []);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setRestaurantsLoading(false);
        }
    }, []);

    const fetchBaseInfo = useCallback(async () => {
        setLoading(true);
        try {
            const configRes = await adminService.getConfig('food_password');
            if (configRes.status === 'success') {
                setCurrentConfig((configRes.data as any) || null);
            }

            const res = await adminService.getFoodPasswordHistory({ page, limit });
            if (res.status === 'success' && res.data) {
                const { list, pagination: pager } = res.data as HistoryListResponse;
                setHistory(list);
                setPagination(pager);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, [page, limit]);

    useEffect(() => {
        fetchBaseInfo();
    }, [fetchBaseInfo]);

    useEffect(() => {
        fetchPrizes();
    }, [fetchPrizes]);

    useEffect(() => {
        fetchRestaurants();
    }, [fetchRestaurants]);

    const columns = useMemo(
        () => [
            { key: 'date', label: '日期', width: '160px' },
            {
                key: 'password',
                label: '口令',
                render: (item: FoodPasswordHistoryItem) => (
                    <code className="px-2 py-1 bg-default-100 rounded text-sm">
                        {item.password}
                    </code>
                ),
            },
            {
                key: 'description',
                label: '说明',
                render: (item: FoodPasswordHistoryItem) => (
                    <span className="text-default-600 text-sm">{item.description || '-'}</span>
                ),
            },
            { key: 'createdAt', label: '记录时间', width: '180px' },
        ],
        []
    );

    const handleSave = async () => {
        if (!form.password.trim()) {
            alert('请输入口令');
            return;
        }
        setSaving(true);
        try {
            const res = await adminService.setFoodPassword({
                password: form.password.trim(),
                description: form.description.trim() || undefined,
            });
            if (res.status === 'success') {
                setForm({ password: '', description: '' });
                await fetchBaseInfo();
                alert('已更新今日口令并记录历史');
            } else {
                alert(res.message || '操作失败');
            }
        } catch (e) {
            alert((e as Error).message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-bold">美食口令管理</h2>
                <Button isIconOnly variant="light" onPress={fetchBaseInfo} isLoading={loading}>
                    <RefreshCw className="w-4 h-4" />
                </Button>
            </div>

            {/* 当前口令与设置 */}
            <Card>
                <CardBody className="space-y-4">
                    <div className="flex flex-col gap-2">
                        <div className="text-sm text-default-500">当前口令（由此处设置）</div>
                        <div className="flex items-center gap-3 flex-wrap">
                            <code className="px-2 py-1 bg-default-100 rounded text-sm min-w-[120px] text-center">
                                {currentConfig?.value || '未设置'}
                            </code>
                            <span className="text-default-500 text-sm">
                                {currentConfig?.description || '—'}
                            </span>
                        </div>
                    </div>

                    <Divider />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <Input
                            label="今日口令"
                            placeholder="输入今日口令"
                            value={form.password}
                            onValueChange={(v) => setForm((s) => ({ ...s, password: v }))}
                            isRequired
                        />
                        <Textarea
                            label="说明（可选）"
                            placeholder="例如：本周福利口令"
                            value={form.description}
                            onValueChange={(v) => setForm((s) => ({ ...s, description: v }))}
                            minRows={1}
                        />
                        <div className="flex items-end">
                            <Button
                                color="primary"
                                startContent={<Save className="w-4 h-4" />}
                                onPress={handleSave}
                                isLoading={saving}
                            >
                                更新口令并记录
                            </Button>
                        </div>
                    </div>
                </CardBody>
            </Card>

            {/* 历史记录 */}
            <PracticalDataTable
                title="历史记录"
                columns={columns}
                data={history}
                loading={loading}
                emptyMessage="暂无历史"
                enablePagination
                total={pagination.total}
                page={pagination.page}
                pageSize={pagination.limit}
                onPageChange={(p) => setPage(p)}
            />

            {/* 奖池管理 */}
            <PrizeManagement
                optionsLoading={prizesLoading}
                onOptionsRefresh={fetchPrizes}
                restaurants={restaurants}
                restaurantsLoading={restaurantsLoading}
            />

            {/* 中奖名单管理 */}
            <WinnerManagement prizes={prizes} prizesLoading={prizesLoading} />
        </div>
    );
}

interface PrizeManagementProps {
    optionsLoading: boolean;
    onOptionsRefresh: () => void | Promise<void>;
    restaurants: Restaurant[];
    restaurantsLoading: boolean;
}

function PrizeManagement({
    optionsLoading,
    onOptionsRefresh,
    restaurants,
    restaurantsLoading,
}: PrizeManagementProps) {
    const [modalOpen, setModalOpen] = useState(false);
    const [editingPrize, setEditingPrize] = useState<Prize | null>(null);
    const [form, setForm] = useState<{ title: string; seq: string; restaurantId: string }>({
        title: '',
        seq: '',
        restaurantId: '',
    });
    const [saving, setSaving] = useState(false);
    const [bulkModalOpen, setBulkModalOpen] = useState(false);
    const [bulkText, setBulkText] = useState('');
    const [bulkLoading, setBulkLoading] = useState(false);
    const [selectedPrizeIds, setSelectedPrizeIds] = useState<string[]>([]);
    const [tableData, setTableData] = useState<Prize[]>([]);
    const [tableLoading, setTableLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [total, setTotal] = useState(0);
    const [keyword, setKeyword] = useState('');

    const fetchPrizeTable = useCallback(async () => {
        setTableLoading(true);
        try {
            const res = await adminService.listPrizes({
                page,
                limit: pageSize,
                keyword: keyword.trim() || undefined,
            });
            if (res.status === 'success' && res.data) {
                const payload = res.data as {
                    list?: Prize[];
                    pagination?: {
                        page?: number;
                        limit?: number;
                        total?: number;
                    };
                };
                const list = Array.isArray(payload.list) ? payload.list : [];
                setTableData(list);
                if (payload.pagination) {
                    const nextPagination = payload.pagination;
                    if (typeof nextPagination.page === 'number' && nextPagination.page !== page) {
                        setPage(nextPagination.page);
                    }
                    if (
                        typeof nextPagination.limit === 'number' &&
                        nextPagination.limit !== pageSize
                    ) {
                        setPageSize(nextPagination.limit);
                    }
                    if (typeof nextPagination.total === 'number') {
                        setTotal(nextPagination.total);
                    } else {
                        setTotal(list.length);
                    }
                } else {
                    setTotal(list.length);
                }
            }
        } catch (error) {
            console.error(error);
        } finally {
            setTableLoading(false);
        }
    }, [page, pageSize, keyword]);

    useEffect(() => {
        fetchPrizeTable();
    }, [fetchPrizeTable]);

    const restaurantOptions = useMemo(
        () => restaurants.map((item) => ({ label: item.name, value: item.id })),
        [restaurants]
    );

    const restaurantSelectItems = useMemo(
        () => [{ label: '不关联餐厅', value: '__none__' }, ...restaurantOptions],
        [restaurantOptions]
    );

    const columns = useMemo(
        () => [
            {
                key: 'seq',
                label: '序号',
                width: '80px',
                render: (item: Prize) => (item.seq?.trim() ? item.seq : '—'),
            },
            {
                key: 'title',
                label: '奖项名称',
                render: (item: Prize) => (
                    <span className="text-sm text-default-700">{item.title}</span>
                ),
            },
            {
                key: 'restaurant',
                label: '关联餐厅',
                render: (item: Prize) => item.restaurant?.name || '—',
            },
            {
                key: 'updatedAt',
                label: '更新时间',
                width: '180px',
                render: (item: Prize) => formatDateTime(item.updatedAt || item.createdAt),
            },
        ],
        []
    );

    const resetForm = () => {
        setForm({ title: '', seq: '', restaurantId: '' });
        setEditingPrize(null);
    };

    const handleOpenCreate = () => {
        setForm({ title: '', seq: '', restaurantId: '' });
        setEditingPrize(null);
        setModalOpen(true);
    };

    const handleEdit = (item: Prize) => {
        setEditingPrize(item);
        setForm({
            title: item.title,
            seq: item.seq ?? '',
            restaurantId: item.restaurantId || '',
        });
        setModalOpen(true);
    };

    const handleDelete = async (item: Prize) => {
        if (!confirm(`确认删除奖项“${item.title}”吗？`)) return;
        try {
            await adminService.deletePrize(item.id);
            if (tableData.length <= 1 && page > 1) {
                setPage((prev) => Math.max(1, prev - 1));
            } else {
                await fetchPrizeTable();
            }
            await Promise.resolve(onOptionsRefresh());
            alert('已删除奖项');
        } catch (error) {
            alert((error as Error).message);
        }
    };

    const handleSubmit = async () => {
        const title = form.title.trim();
        if (!title) {
            alert('请输入奖项名称');
            return;
        }

        const seqValue = form.seq.trim();

        setSaving(true);
        try {
            if (editingPrize) {
                await adminService.updatePrize({
                    id: editingPrize.id,
                    title,
                    seq: seqValue || undefined,
                    restaurantId: form.restaurantId ? form.restaurantId : null,
                });
                alert('奖项已更新');
            } else {
                await adminService.createPrize({
                    title,
                    seq: seqValue || undefined,
                    restaurantId: form.restaurantId || undefined,
                });
                alert('奖项已创建');
            }
            await Promise.all([fetchPrizeTable(), Promise.resolve(onOptionsRefresh())]);
            setModalOpen(false);
            resetForm();
        } catch (error) {
            alert((error as Error).message);
        } finally {
            setSaving(false);
        }
    };

    const closeModal = () => {
        setModalOpen(false);
        resetForm();
    };

    return (
        <Card>
            <CardBody className="space-y-6">
                <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold">奖池管理</h3>
                    <Button
                        isIconOnly
                        variant="light"
                        onPress={() => {
                            void (async () => {
                                await fetchPrizeTable();
                                await Promise.resolve(onOptionsRefresh());
                            })();
                        }}
                        isLoading={tableLoading || optionsLoading}
                    >
                        <RefreshCw className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="flat"
                        startContent={<Upload className="w-4 h-4" />}
                        onPress={() => setBulkModalOpen(true)}
                        isDisabled={tableLoading}
                    >
                        批量导入
                    </Button>
                    <Button
                        variant="flat"
                        color="danger"
                        startContent={<Trash2 className="w-4 h-4" />}
                        onPress={async () => {
                            if (!selectedPrizeIds.length) {
                                alert('请先勾选需要删除的奖项');
                                return;
                            }
                            if (!confirm(`确认删除选中的 ${selectedPrizeIds.length} 个奖项吗？`))
                                return;
                            try {
                                const res = await adminService.bulkDeletePrizes({
                                    ids: selectedPrizeIds,
                                });
                                if (res.status === 'success') {
                                    const count =
                                        (res.data as any)?.count ?? selectedPrizeIds.length;
                                    alert(`已删除 ${count} 个奖项`);
                                    setSelectedPrizeIds([]);
                                    await Promise.all([
                                        fetchPrizeTable(),
                                        Promise.resolve(onOptionsRefresh()),
                                    ]);
                                } else {
                                    alert(res.message || '批量删除失败');
                                }
                            } catch (e) {
                                alert((e as Error).message);
                            }
                        }}
                        isDisabled={tableLoading || selectedPrizeIds.length === 0}
                    >
                        批量删除{selectedPrizeIds.length ? `（${selectedPrizeIds.length}）` : ''}
                    </Button>
                </div>

                <PracticalDataTable
                    title="奖项列表"
                    columns={columns}
                    data={tableData}
                    loading={tableLoading}
                    emptyMessage="尚未创建任何奖项"
                    onAdd={handleOpenCreate}
                    addButtonText="新增奖项"
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    searchPlaceholder="搜索奖项名称、序号或餐厅"
                    searchValue={keyword}
                    onSearchChange={(value) => {
                        setKeyword(value);
                        setPage(1);
                    }}
                    enablePagination
                    total={total}
                    page={page}
                    pageSize={pageSize}
                    onPageChange={(next) => setPage(next)}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                    selectable
                    selectedIds={selectedPrizeIds}
                    onSelectionChange={setSelectedPrizeIds}
                />

                <Modal isOpen={modalOpen} onClose={closeModal} size="lg" scrollBehavior="inside">
                    <ModalContent>
                        {(onClose) => (
                            <>
                                <ModalHeader className="flex flex-col gap-1">
                                    {editingPrize ? '编辑奖项' : '新增奖项'}
                                </ModalHeader>
                                <ModalBody className="space-y-4">
                                    <Input
                                        label="奖项名称"
                                        placeholder="如：一等奖"
                                        value={form.title}
                                        onValueChange={(v) =>
                                            setForm((prev) => ({ ...prev, title: v }))
                                        }
                                        isRequired
                                    />
                                    <Input
                                        label="展示序号"
                                        placeholder="显示在列表中的序号，如 1-1，可选"
                                        value={form.seq}
                                        onValueChange={(v) =>
                                            setForm((prev) => ({ ...prev, seq: v }))
                                        }
                                    />
                                    <Select
                                        label="关联餐厅（可选）"
                                        placeholder={restaurantsLoading ? '加载中...' : '选择餐厅'}
                                        selectedKeys={form.restaurantId ? [form.restaurantId] : []}
                                        onSelectionChange={(keys) => {
                                            const value = Array.from(keys)[0] as string | undefined;
                                            if (!value || value === '__none__') {
                                                setForm((prev) => ({ ...prev, restaurantId: '' }));
                                            } else {
                                                setForm((prev) => ({
                                                    ...prev,
                                                    restaurantId: value,
                                                }));
                                            }
                                        }}
                                        isDisabled={restaurantsLoading}
                                        items={restaurantSelectItems}
                                    >
                                        {(option) => (
                                            <SelectItem key={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        )}
                                    </Select>
                                </ModalBody>
                                <ModalFooter>
                                    <Button
                                        variant="light"
                                        onPress={() => {
                                            onClose();
                                            closeModal();
                                        }}
                                    >
                                        取消
                                    </Button>
                                    <Button
                                        color="primary"
                                        onPress={handleSubmit}
                                        isLoading={saving}
                                    >
                                        {editingPrize ? '保存修改' : '创建奖项'}
                                    </Button>
                                </ModalFooter>
                            </>
                        )}
                    </ModalContent>
                </Modal>

                <Modal
                    isOpen={bulkModalOpen}
                    onClose={() => {
                        setBulkModalOpen(false);
                        setBulkText('');
                    }}
                    size="3xl"
                    scrollBehavior="inside"
                >
                    <ModalContent>
                        {(onClose) => (
                            <>
                                <ModalHeader className="flex flex-col gap-2">
                                    批量导入奖项
                                    <p className="text-sm text-default-500 font-normal">
                                        每行输入一个奖项，使用逗号分隔字段：“序号,奖项名称,餐厅ID或名称”。
                                        序号可留空，餐厅可填写餐厅名称或保持空白。
                                    </p>
                                </ModalHeader>
                                <ModalBody className="space-y-4">
                                    <Textarea
                                        label="批量数据"
                                        placeholder={`示例：\n1-1,一等奖,奶茶小店\n1-2,二等奖,`}
                                        minRows={10}
                                        value={bulkText}
                                        onValueChange={setBulkText}
                                    />
                                </ModalBody>
                                <ModalFooter>
                                    <Button
                                        variant="light"
                                        onPress={() => {
                                            onClose();
                                            setBulkModalOpen(false);
                                            setBulkText('');
                                        }}
                                    >
                                        取消
                                    </Button>
                                    <Button
                                        color="primary"
                                        isLoading={bulkLoading}
                                        onPress={async () => {
                                            const lines = bulkText
                                                .split('\n')
                                                .map((line) => line.trim())
                                                .filter(Boolean);

                                            if (!lines.length) {
                                                alert('请粘贴至少一行数据');
                                                return;
                                            }

                                            const errors: string[] = [];
                                            const payload: Array<{
                                                title: string;
                                                seq?: string;
                                                restaurantId?: string;
                                            }> = [];

                                            lines.forEach((line, index) => {
                                                const parts = line
                                                    .split(',')
                                                    .map((part) => part.trim());
                                                const [seqValue, title, restaurantRef] = parts;

                                                if (!title) {
                                                    errors.push(`第 ${index + 1} 行缺少奖项名称`);
                                                    return;
                                                }

                                                let restaurantId: string | undefined;
                                                if (restaurantRef) {
                                                    const match = restaurants.find((item) => {
                                                        const normalized =
                                                            restaurantRef.toLowerCase();
                                                        return (
                                                            item.id === restaurantRef ||
                                                            item.name.toLowerCase() === normalized
                                                        );
                                                    });

                                                    if (!match) {
                                                        errors.push(
                                                            `第 ${index + 1} 行餐厅“${restaurantRef}”未找到`
                                                        );
                                                    } else {
                                                        restaurantId = match.id;
                                                    }
                                                }

                                                payload.push({
                                                    title,
                                                    seq: seqValue || undefined,
                                                    restaurantId,
                                                });
                                            });

                                            if (!payload.length) {
                                                alert(
                                                    errors.length
                                                        ? errors.join('\n')
                                                        : '没有有效的数据可导入'
                                                );
                                                return;
                                            }

                                            setBulkLoading(true);
                                            try {
                                                const res =
                                                    await adminService.bulkCreatePrizes(payload);
                                                if (res.status === 'success') {
                                                    const count =
                                                        (res.data as any)?.count || payload.length;
                                                    const serverErrors: string[] = Array.isArray(
                                                        (res.data as any)?.errors
                                                    )
                                                        ? (
                                                              (res.data as any)?.errors as string[]
                                                          ).filter(Boolean)
                                                        : [];
                                                    const allErrors = [...errors, ...serverErrors];
                                                    const warning = allErrors.length
                                                        ? `\n其中有 ${allErrors.length} 条记录被跳过。`
                                                        : '';
                                                    alert(
                                                        `成功导入 ${count} 个奖项。${warning}`.trim()
                                                    );
                                                    await Promise.all([
                                                        fetchPrizeTable(),
                                                        Promise.resolve(onOptionsRefresh()),
                                                    ]);
                                                    setBulkText('');
                                                    setBulkModalOpen(false);
                                                    onClose();
                                                } else {
                                                    alert(res.message || '导入失败');
                                                }
                                            } catch (error) {
                                                alert((error as Error).message);
                                            } finally {
                                                setBulkLoading(false);
                                            }
                                        }}
                                    >
                                        导入
                                    </Button>
                                </ModalFooter>
                            </>
                        )}
                    </ModalContent>
                </Modal>
            </CardBody>
        </Card>
    );
}

interface WinnerManagementProps {
    prizes: Prize[];
    prizesLoading: boolean;
}

function WinnerManagement({ prizes, prizesLoading }: WinnerManagementProps) {
    const [winners, setWinners] = useState<PrizeWinnerItem[]>([]);
    const [modalOpen, setModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(50);
    const [total, setTotal] = useState(0);
    const [keyword, setKeyword] = useState('');
    const [form, setForm] = useState<{
        name: string;
        prizeSeq: string;
        selectedPrizeId: string;
        date: string;
    }>({ name: '', prizeSeq: '', selectedPrizeId: '', date: getLocalDateInput() });
    const [bulkModalOpen, setBulkModalOpen] = useState(false);
    const [bulkText, setBulkText] = useState('');
    const [bulkLoading, setBulkLoading] = useState(false);
    const [dateFilter, setDateFilter] = useState<string>('');
    const [selectedWinnerIds, setSelectedWinnerIds] = useState<string[]>([]);

    const prizeOptions = useMemo<Array<{ label: string; value: string }>>(
        () =>
            prizes.map((item) => ({
                label: `${item.seq?.trim() ? `${item.seq.trim()} - ` : ''}${item.title}`,
                value: item.id,
            })),
        [prizes]
    );

    const [tableLoading, setTableLoading] = useState(false);
    const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
    const [bulkDeleteIdsText, setBulkDeleteIdsText] = useState('');
    const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);

    const fetchWinners = useCallback(async () => {
        setTableLoading(true);
        try {
            const res = await adminService.listWinners({
                page,
                limit: pageSize,
                keyword: keyword.trim() || undefined,
                date: dateFilter || undefined,
            });
            if (res.status === 'success' && res.data) {
                const payload = res.data as {
                    list?: PrizeWinnerItem[];
                    pagination?: { page?: number; limit?: number; total?: number };
                };
                const list = Array.isArray(payload.list) ? payload.list : [];
                setWinners(list);
                if (payload.pagination) {
                    const next = payload.pagination;
                    if (typeof next.page === 'number' && next.page !== page) setPage(next.page);
                    if (typeof next.limit === 'number' && next.limit !== pageSize)
                        setPageSize(next.limit);
                    if (typeof next.total === 'number') setTotal(next.total);
                    else setTotal(list.length);
                } else {
                    setTotal(list.length);
                }
            }
        } catch (error) {
            console.error(error);
        } finally {
            setTableLoading(false);
        }
    }, [page, pageSize, keyword, dateFilter]);

    useEffect(() => {
        void fetchWinners();
    }, [fetchWinners]);

    const handleOpenModal = () => {
        setForm({ name: '', prizeSeq: '', selectedPrizeId: '', date: getLocalDateInput() });
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
    };

    const handleSubmit = async () => {
        if (!form.name.trim()) {
            alert('请输入姓名');
            return;
        }
        if (!form.prizeSeq.trim() && !form.selectedPrizeId) {
            alert('请输入奖项序号或选择奖项');
            return;
        }
        setSaving(true);
        try {
            const res = await adminService.addWinner({
                name: form.name.trim(),
                prizeSeq: form.prizeSeq.trim(),
                date: form.date,
                prizeId: form.selectedPrizeId || undefined,
            });
            if (res.status === 'success') {
                alert('已添加中奖记录');
                closeModal();
                await fetchWinners();
            } else {
                alert(res.message || '添加失败');
            }
        } catch (e) {
            alert((e as Error).message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: PrizeWinnerItem) => {
        if (!confirm('确认删除该中奖记录吗？')) return;
        try {
            const res = await adminService.deleteWinner(item.id);
            if (res.status === 'success') {
                alert('已删除');
                await fetchWinners();
            } else {
                alert(res.message || '删除失败');
            }
        } catch (e) {
            alert((e as Error).message);
        }
    };

    const columns = useMemo(
        () => [
            { key: 'name', label: '姓名', render: (item: PrizeWinnerItem) => item.name },
            {
                key: 'prize',
                label: '奖项名称',
                render: (item: PrizeWinnerItem) => item.prize?.title || '—',
            },
            {
                key: 'restaurant',
                label: '关联餐厅',
                render: (item: PrizeWinnerItem) => item.prize?.restaurant?.name || '—',
            },
            {
                key: 'date',
                label: '中奖日期',
                width: '140px',
                render: (item: PrizeWinnerItem) => item.date || '—',
            },
            {
                key: 'createdAt',
                label: '记录时间',
                width: '180px',
                render: (item: PrizeWinnerItem) => formatDateTime(item.createdAt),
            },
        ],
        []
    );

    return (
        <Card>
            <CardBody className="space-y-6">
                <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    <h3 className="text-lg font-semibold">中奖名单管理</h3>
                    <Button
                        isIconOnly
                        variant="light"
                        onPress={() => {
                            void fetchWinners();
                        }}
                        isLoading={tableLoading}
                    >
                        <RefreshCw className="w-4 h-4" />
                    </Button>
                    <Button
                        variant="flat"
                        startContent={<Upload className="w-4 h-4" />}
                        onPress={() => setBulkModalOpen(true)}
                        isDisabled={tableLoading}
                    >
                        批量导入
                    </Button>
                </div>

                <PracticalDataTable
                    title="中奖名单"
                    columns={columns}
                    data={winners}
                    loading={tableLoading}
                    emptyMessage="暂无符合条件的中奖记录"
                    onAdd={handleOpenModal}
                    addButtonText="添加中奖者"
                    onDelete={handleDelete}
                    searchPlaceholder="按姓名、序号或奖项搜索"
                    searchValue={keyword}
                    onSearchChange={(value) => {
                        setKeyword(value);
                        setPage(1);
                    }}
                    selectable
                    selectedIds={selectedWinnerIds}
                    onSelectionChange={setSelectedWinnerIds}
                    customHeaderContent={
                        <div className="flex items-center gap-3">
                            <Input
                                type="date"
                                label="中奖日期筛选"
                                labelPlacement="outside-left"
                                value={dateFilter}
                                onValueChange={(v) => {
                                    setDateFilter(v);
                                    setPage(1);
                                }}
                                className="w-[220px]"
                            />
                            <Button
                                variant="flat"
                                onPress={() => {
                                    setDateFilter('');
                                    setPage(1);
                                }}
                            >
                                清除日期
                            </Button>
                            <Button
                                variant="flat"
                                color="danger"
                                startContent={<Trash2 className="w-4 h-4" />}
                                onPress={async () => {
                                    if (!selectedWinnerIds.length) {
                                        alert('请先勾选需要删除的记录');
                                        return;
                                    }
                                    if (
                                        !confirm(
                                            `确认删除所选 ${selectedWinnerIds.length} 条中奖记录?`
                                        )
                                    )
                                        return;
                                    try {
                                        const res = await adminService.bulkDeleteWinners({
                                            ids: selectedWinnerIds,
                                        });
                                        if (res.status === 'success') {
                                            const count =
                                                (res.data as any)?.count ??
                                                selectedWinnerIds.length;
                                            alert(`已删除 ${count} 条中奖记录`);
                                            setSelectedWinnerIds([]);
                                            await fetchWinners();
                                        } else {
                                            alert(res.message || '批量删除失败');
                                        }
                                    } catch (e) {
                                        alert((e as Error).message);
                                    }
                                }}
                                isDisabled={tableLoading || selectedWinnerIds.length === 0}
                            >
                                批量删除
                                {selectedWinnerIds.length ? `（${selectedWinnerIds.length}）` : ''}
                            </Button>
                        </div>
                    }
                    enablePagination
                    total={total}
                    page={page}
                    pageSize={pageSize}
                    onPageChange={(next) => setPage(next)}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                />

                {/* 批量删除中奖者 */}
                <Modal
                    isOpen={bulkDeleteOpen}
                    onClose={() => {
                        setBulkDeleteOpen(false);
                        setBulkDeleteIdsText('');
                    }}
                    size="2xl"
                    scrollBehavior="inside"
                >
                    <ModalContent>
                        {(onClose) => (
                            <>
                                <ModalHeader className="flex flex-col gap-2">
                                    批量删除中奖记录
                                    <p className="text-sm text-default-500 font-normal">
                                        方式一：选择上方日期后，点击“按日期清空”。方式二：粘贴要删除的中奖记录ID，一行一个。
                                    </p>
                                </ModalHeader>
                                <ModalBody className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <Input
                                            type="date"
                                            label="按日期清空"
                                            labelPlacement="outside-left"
                                            value={dateFilter}
                                            onValueChange={setDateFilter}
                                            className="w-[220px]"
                                        />
                                        <Button
                                            color="danger"
                                            variant="flat"
                                            onPress={async () => {
                                                if (!dateFilter) {
                                                    alert('请选择日期');
                                                    return;
                                                }
                                                setBulkDeleteLoading(true);
                                                try {
                                                    const res =
                                                        await adminService.bulkDeleteWinners({
                                                            date: dateFilter,
                                                        });
                                                    if (res.status === 'success') {
                                                        const count = (res.data as any)?.count ?? 0;
                                                        alert(`已删除 ${count} 条中奖记录`);
                                                        await fetchWinners();
                                                        setBulkDeleteOpen(false);
                                                        onClose();
                                                    } else {
                                                        alert(res.message || '删除失败');
                                                    }
                                                } catch (e) {
                                                    alert((e as Error).message);
                                                } finally {
                                                    setBulkDeleteLoading(false);
                                                }
                                            }}
                                            isLoading={bulkDeleteLoading}
                                        >
                                            按日期清空
                                        </Button>
                                    </div>
                                    <Textarea
                                        label="按ID批量删除"
                                        placeholder={`示例：\nck_winner_1\nck_winner_2`}
                                        minRows={8}
                                        value={bulkDeleteIdsText}
                                        onValueChange={setBulkDeleteIdsText}
                                    />
                                </ModalBody>
                                <ModalFooter>
                                    <Button
                                        variant="light"
                                        onPress={() => {
                                            onClose();
                                            setBulkDeleteOpen(false);
                                            setBulkDeleteIdsText('');
                                        }}
                                    >
                                        取消
                                    </Button>
                                    <Button
                                        color="danger"
                                        isLoading={bulkDeleteLoading}
                                        onPress={async () => {
                                            const ids = bulkDeleteIdsText
                                                .split('\n')
                                                .map((l) => l.trim())
                                                .filter(Boolean);
                                            if (!ids.length) {
                                                alert('请至少提供一个ID，或使用按日期清空');
                                                return;
                                            }
                                            setBulkDeleteLoading(true);
                                            try {
                                                const res = await adminService.bulkDeleteWinners({
                                                    ids,
                                                });
                                                if (res.status === 'success') {
                                                    const count = (res.data as any)?.count ?? 0;
                                                    alert(`已删除 ${count} 条中奖记录`);
                                                    await fetchWinners();
                                                    setBulkDeleteIdsText('');
                                                    setBulkDeleteOpen(false);
                                                    onClose();
                                                } else {
                                                    alert(res.message || '删除失败');
                                                }
                                            } catch (e) {
                                                alert((e as Error).message);
                                            } finally {
                                                setBulkDeleteLoading(false);
                                            }
                                        }}
                                    >
                                        确认删除
                                    </Button>
                                </ModalFooter>
                            </>
                        )}
                    </ModalContent>
                </Modal>

                <Modal isOpen={modalOpen} onClose={closeModal} size="lg" scrollBehavior="inside">
                    <ModalContent>
                        {(onClose) => (
                            <>
                                <ModalHeader className="flex flex-col gap-1">
                                    添加中奖者
                                </ModalHeader>
                                <ModalBody className="space-y-4">
                                    <Input
                                        label="中奖者姓名"
                                        placeholder="输入姓名"
                                        value={form.name}
                                        onValueChange={(value) =>
                                            setForm((prev) => ({ ...prev, name: value }))
                                        }
                                        isRequired
                                    />
                                    <Select
                                        label="快速选择奖项"
                                        placeholder={prizesLoading ? '加载中...' : '请选择奖项'}
                                        selectedKeys={
                                            form.selectedPrizeId ? [form.selectedPrizeId] : []
                                        }
                                        onSelectionChange={(keys: Selection) => {
                                            const value =
                                                keys === 'all'
                                                    ? undefined
                                                    : (Array.from(keys)[0] as string | undefined);
                                            const target = prizes.find((item) => item.id === value);
                                            setForm((prev) => ({
                                                ...prev,
                                                selectedPrizeId: value || '',
                                                prizeSeq: target?.seq?.trim() ?? prev.prizeSeq,
                                            }));
                                        }}
                                        isDisabled={prizesLoading}
                                        items={prizeOptions}
                                    >
                                        {(option: { label: string; value: string }) => (
                                            <SelectItem key={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        )}
                                    </Select>
                                    <Input
                                        label="奖项序号"
                                        placeholder="与奖池序号一致，例如 A-01"
                                        value={form.prizeSeq}
                                        onValueChange={(value) =>
                                            setForm((prev) => {
                                                const normalized = value.trim().toLowerCase();
                                                const matched = prizes.find(
                                                    (item) =>
                                                        item.seq?.trim().toLowerCase() ===
                                                        normalized
                                                );
                                                return {
                                                    ...prev,
                                                    prizeSeq: value,
                                                    selectedPrizeId:
                                                        matched?.id || prev.selectedPrizeId,
                                                };
                                            })
                                        }
                                        isRequired
                                    />
                                    <Input
                                        label="中奖日期"
                                        type="date"
                                        value={form.date}
                                        max={getLocalDateInput()}
                                        onValueChange={(value) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                date: value || getLocalDateInput(),
                                            }))
                                        }
                                    />
                                </ModalBody>
                                <ModalFooter>
                                    <Button
                                        variant="light"
                                        onPress={() => {
                                            onClose();
                                            closeModal();
                                        }}
                                    >
                                        取消
                                    </Button>
                                    <Button
                                        color="primary"
                                        onPress={handleSubmit}
                                        isLoading={saving}
                                    >
                                        保存
                                    </Button>
                                </ModalFooter>
                            </>
                        )}
                    </ModalContent>
                </Modal>

                <Modal
                    isOpen={bulkModalOpen}
                    onClose={() => {
                        setBulkModalOpen(false);
                        setBulkText('');
                    }}
                    size="3xl"
                    scrollBehavior="inside"
                >
                    <ModalContent>
                        {(onClose) => (
                            <>
                                <ModalHeader className="flex flex-col gap-2">
                                    批量导入中奖者
                                    <p className="text-sm text-default-500 font-normal">
                                        每行输入一条记录，使用逗号分隔：“姓名,奖项序号,日期(可选)”。
                                        序号将用于关联奖项，不填写日期则默认使用所选日期。
                                    </p>
                                </ModalHeader>
                                <ModalBody className="space-y-4">
                                    <Textarea
                                        label="批量数据"
                                        placeholder={`示例：\n张三,A-01,2025-05-01\n李四,B-02`}
                                        minRows={10}
                                        value={bulkText}
                                        onValueChange={setBulkText}
                                    />
                                </ModalBody>
                                <ModalFooter>
                                    <Button
                                        variant="light"
                                        onPress={() => {
                                            onClose();
                                            setBulkModalOpen(false);
                                            setBulkText('');
                                        }}
                                    >
                                        取消
                                    </Button>
                                    <Button
                                        color="primary"
                                        isLoading={bulkLoading}
                                        onPress={async () => {
                                            const lines = bulkText
                                                .split('\n')
                                                .map((line) => line.trim())
                                                .filter(Boolean);

                                            if (!lines.length) {
                                                alert('请粘贴至少一行数据');
                                                return;
                                            }

                                            const skipped: string[] = [];
                                            const warnings: string[] = [];
                                            const payload: Array<{
                                                name: string;
                                                prizeSeq: string;
                                                date?: string;
                                            }> = [];
                                            const today = getLocalDateInput();

                                            lines.forEach((line, index) => {
                                                const parts = line
                                                    .split(',')
                                                    .map((part) => part.trim());
                                                const [rawName, rawSeq, rawDate] = parts;
                                                const name = rawName?.trim() ?? '';
                                                const prizeRef = rawSeq?.trim() ?? '';
                                                const dateInput = rawDate?.trim();

                                                if (!name) {
                                                    skipped.push(`第 ${index + 1} 行缺少姓名`);
                                                    return;
                                                }
                                                if (!prizeRef) {
                                                    skipped.push(`第 ${index + 1} 行缺少奖项序号`);
                                                    return;
                                                }

                                                const prizeSeq = prizeRef;
                                                const prizeMatch = prizes.find(
                                                    (item) =>
                                                        item.seq?.trim().toLowerCase() ===
                                                        prizeSeq.toLowerCase()
                                                );
                                                if (!prizeMatch) {
                                                    warnings.push(
                                                        `第 ${index + 1} 行未匹配到奖项序号“${prizeRef}”，将按原序号保存`
                                                    );
                                                }

                                                const dateValue = dateInput || today;

                                                payload.push({
                                                    name,
                                                    prizeSeq,
                                                    date: dateValue,
                                                });
                                            });

                                            if (!payload.length) {
                                                alert(
                                                    skipped.length
                                                        ? skipped.join('\n')
                                                        : '没有有效的数据可导入'
                                                );
                                                return;
                                            }

                                            setBulkLoading(true);
                                            try {
                                                const res =
                                                    await adminService.bulkAddWinners(payload);
                                                if (res.status === 'success') {
                                                    const count =
                                                        (res.data as any)?.count || payload.length;
                                                    const serverErrors: string[] = Array.isArray(
                                                        (res.data as any)?.errors
                                                    )
                                                        ? (
                                                              (res.data as any)?.errors as string[]
                                                          ).filter(Boolean)
                                                        : [];
                                                    const allMessages = [
                                                        ...skipped,
                                                        ...warnings,
                                                        ...serverErrors,
                                                    ];
                                                    const warningMessage = allMessages.length
                                                        ? `其中有 ${allMessages.length} 条提示：\n${allMessages.join(
                                                              '\n'
                                                          )}`
                                                        : '';
                                                    alert(
                                                        warningMessage
                                                            ? `成功导入 ${count} 条中奖记录。\n${warningMessage}`
                                                            : `成功导入 ${count} 条中奖记录。`
                                                    );
                                                    await fetchWinners();
                                                    setBulkText('');
                                                    setBulkModalOpen(false);
                                                    onClose();
                                                } else {
                                                    alert(res.message || '导入失败');
                                                }
                                            } catch (error) {
                                                alert((error as Error).message);
                                            } finally {
                                                setBulkLoading(false);
                                            }
                                        }}
                                    >
                                        导入
                                    </Button>
                                </ModalFooter>
                            </>
                        )}
                    </ModalContent>
                </Modal>
            </CardBody>
        </Card>
    );
}
