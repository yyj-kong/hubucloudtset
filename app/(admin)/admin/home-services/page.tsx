'use client';

import { useEffect, useState } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Button,
    Card,
    CardBody,
    Switch,
    Modal,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    Input,
    Textarea,
    useDisclosure,
} from '@heroui/react';
import { GripVertical, Pencil, Trash2, Plus, Sparkles } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { toast, Toaster } from 'sonner';

import { AdminGuard } from '@/components/common/admin-guard';
import AdminLayout from '@/components/layouts/admin-layout';
import { useAdmin } from '@/hooks/use-admin';

interface HomeService {
    id: string;
    title: string;
    href: string;
    icon: string;
    description: string;
    color: string;
    order: number;
    enabled: boolean;
    isComingSoon: boolean;
    isExternal: boolean;
}

interface SortableItemProps {
    service: HomeService;
    onEdit: (service: HomeService) => void;
    onDelete: (id: string) => void;
    onToggle: (id: string, enabled: boolean) => void;
}

function SortableItem({ service, onEdit, onDelete, onToggle }: SortableItemProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: service.id,
    });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    const isTailwindColor = (c: string) => typeof c === 'string' && !c.startsWith('#');
    const iconName = service.icon === 'HomeIcon' ? 'Home' : service.icon;
    const Icon = (LucideIcons as any)[iconName] || Sparkles;

    return (
        <div ref={setNodeRef} style={style}>
            <Card className="mb-2">
                <CardBody className="flex flex-row items-center gap-3 p-4">
                    {/* 拖拽手柄 */}
                    <div
                        {...attributes}
                        {...listeners}
                        className="cursor-grab active:cursor-grabbing"
                    >
                        <GripVertical className="text-gray-400" size={20} />
                    </div>

                    {/* 图标预览 */}
                    <div
                        className={
                            'w-12 h-12 rounded-lg flex items-center justify-center ' +
                            (isTailwindColor(service.color) ? service.color : '')
                        }
                        style={
                            isTailwindColor(service.color)
                                ? undefined
                                : { backgroundColor: service.color }
                        }
                    >
                        <Icon
                            className={isTailwindColor(service.color) ? '' : 'text-white'}
                            size={18}
                        />
                    </div>

                    {/* 服务信息 */}
                    <div className="flex-1">
                        <h3 className="font-semibold">{service.title}</h3>
                        <p className="text-sm text-gray-500 truncate">{service.description}</p>
                        <p className="text-xs text-gray-400">链接: {service.href}</p>
                    </div>

                    {/* 标签 */}
                    <div className="flex gap-2 text-xs">
                        {service.isComingSoon && (
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded">
                                即将开放
                            </span>
                        )}
                        {service.isExternal && (
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">
                                外部链接
                            </span>
                        )}
                    </div>

                    {/* 启用/禁用开关 */}
                    <Switch
                        size="sm"
                        isSelected={service.enabled}
                        onValueChange={(enabled) => onToggle(service.id, enabled)}
                    />

                    {/* 操作按钮 */}
                    <div className="flex gap-2">
                        <Button
                            isIconOnly
                            size="sm"
                            variant="light"
                            onPress={() => onEdit(service)}
                        >
                            <Pencil size={16} />
                        </Button>
                        <Button
                            isIconOnly
                            size="sm"
                            color="danger"
                            variant="light"
                            onPress={() => onDelete(service.id)}
                        >
                            <Trash2 size={16} />
                        </Button>
                    </div>
                </CardBody>
            </Card>
        </div>
    );
}

export default function HomeServicesPageWithLayout() {
    const { user, adminStats, logout } = useAdmin();

    return (
        <AdminLayout user={user || undefined} adminStats={adminStats} onLogout={logout}>
            <HomeServicesPage />
        </AdminLayout>
    );
}
export function HomeServicesPage() {
    const [services, setServices] = useState<HomeService[]>([]);
    const [loading, setLoading] = useState(true);
    const { isOpen, onOpen, onClose } = useDisclosure();
    const [editingService, setEditingService] = useState<HomeService | null>(null);
    const [formData, setFormData] = useState({
        title: '',
        href: '',
        icon: '',
        description: '',
        color: 'bg-sky-50 hover:bg-sky-100 text-sky-600',
        isComingSoon: false,
        isExternal: false,
    });
    const [useCustomColor, setUseCustomColor] = useState<boolean>(false);

    const COLOR_PRESETS: { label: string; value: string }[] = [
        { label: '天蓝', value: 'bg-sky-50 hover:bg-sky-100 text-sky-600' },
        { label: '青绿', value: 'bg-teal-50 hover:bg-teal-100 text-teal-600' },
        { label: '青', value: 'bg-cyan-50 hover:bg-cyan-100 text-cyan-600' },
        { label: '玫红', value: 'bg-rose-50 hover:bg-rose-100 text-rose-600' },
        { label: '蓝', value: 'bg-blue-50 hover:bg-blue-100 text-blue-600' },
        { label: '橙', value: 'bg-orange-50 hover:bg-orange-100 text-orange-600' },
        { label: '红', value: 'bg-red-50 hover:bg-red-100 text-red-600' },
        { label: '琥珀', value: 'bg-amber-50 hover:bg-amber-100 text-amber-600' },
        { label: '紫罗兰', value: 'bg-violet-50 hover:bg-violet-100 text-violet-600' },
        { label: '靛青', value: 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600' },
        { label: '紫', value: 'bg-purple-50 hover:bg-purple-100 text-purple-600' },
        { label: '绿', value: 'bg-green-50 hover:bg-green-100 text-green-600' },
        { label: '粉', value: 'bg-pink-50 hover:bg-pink-100 text-pink-600' },
    ];

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    // 加载服务列表
    const fetchServices = async () => {
        try {
            const res = await fetch('/api/admin/home-services', {
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
                },
            });
            const data = await res.json();
            if (data.status === 'success' && data.data) {
                setServices(data.data);
            }
        } catch (error) {
            console.error('加载失败:', error);
            toast.error('加载服务列表失败');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchServices();
    }, []);

    // 拖拽结束
    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;

        if (over && active.id !== over.id) {
            const oldIndex = services.findIndex((s) => s.id === active.id);
            const newIndex = services.findIndex((s) => s.id === over.id);

            const newServices = arrayMove(services, oldIndex, newIndex);
            setServices(newServices);

            // 更新顺序到后端
            try {
                const updates = newServices.map((service, index) => ({
                    id: service.id,
                    order: index,
                }));

                const res = await fetch('/api/admin/home-services', {
                    method: 'PATCH',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
                    },
                    body: JSON.stringify({ services: updates }),
                });

                const data = await res.json();
                if (!(data.status === 'success')) {
                    throw new Error(data.message || '保存排序失败');
                }
                toast.success('排序已保存');
            } catch (error) {
                console.error('更新排序失败:', error);
                toast.error('更新排序失败');
                fetchServices(); // 重新加载
            }
        }
    };

    // 启用/禁用切换
    const handleToggle = async (id: string, enabled: boolean) => {
        try {
            const res = await fetch(`/api/admin/home-services/${id}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
                },
                body: JSON.stringify({ enabled }),
            });

            const data = await res.json();
            if (data.status === 'success') {
                setServices(services.map((s) => (s.id === id ? { ...s, enabled } : s)));
                toast.success(enabled ? '已启用' : '已禁用');
            } else {
                throw new Error(data.message || '操作失败');
            }
        } catch (error) {
            console.error('切换失败:', error);
            toast.error('操作失败');
        }
    };

    // 删除服务
    const handleDelete = async (id: string) => {
        if (!confirm('确定要删除这个服务吗?')) return;

        try {
            const res = await fetch(`/api/admin/home-services/${id}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
                },
            });

            const data = await res.json();
            if (data.status === 'success') {
                setServices(services.filter((s) => s.id !== id));
                toast.success('删除成功');
            } else {
                throw new Error(data.message || '删除失败');
            }
        } catch (error) {
            console.error('删除失败:', error);
            toast.error('删除失败');
        }
    };

    // 编辑服务
    const handleEdit = (service: HomeService) => {
        setEditingService(service);
        setFormData({
            title: service.title,
            href: service.href,
            icon: service.icon,
            description: service.description,
            color: service.color,
            isComingSoon: service.isComingSoon,
            isExternal: service.isExternal,
        });
        setUseCustomColor(service.color.startsWith('#'));
        onOpen();
    };

    // 新增服务
    const handleAdd = () => {
        setEditingService(null);
        setFormData({
            title: '',
            href: '',
            icon: '',
            description: '',
            color: COLOR_PRESETS[0].value,
            isComingSoon: false,
            isExternal: false,
        });
        setUseCustomColor(false);
        onOpen();
    };

    // 提交表单
    const handleSubmit = async () => {
        try {
            const url = editingService
                ? `/api/admin/home-services/${editingService.id}`
                : '/api/admin/home-services';
            const method = editingService ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
                },
                body: JSON.stringify(formData),
            });

            const data = await res.json();
            if (data.status === 'success') {
                toast.success(editingService ? '更新成功' : '添加成功');
                onClose();
                fetchServices();
            } else {
                throw new Error(data.message || '操作失败');
            }
        } catch (error) {
            console.error('操作失败:', error);
            toast.error('操作失败');
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center h-96">
                <p>加载中...</p>
            </div>
        );
    }

    return (
        <AdminGuard>
            <div className="container mx-auto p-6">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold">主页服务管理</h1>
                    <Button color="primary" startContent={<Plus size={20} />} onPress={handleAdd}>
                        添加服务
                    </Button>
                </div>

                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                >
                    <SortableContext
                        items={services.map((s) => s.id)}
                        strategy={verticalListSortingStrategy}
                    >
                        {services.map((service) => (
                            <SortableItem
                                key={service.id}
                                service={service}
                                onEdit={handleEdit}
                                onDelete={handleDelete}
                                onToggle={handleToggle}
                            />
                        ))}
                    </SortableContext>
                </DndContext>

                {services.length === 0 && (
                    <Card>
                        <CardBody className="text-center py-12">
                            <p className="text-gray-500">暂无服务,点击上方按钮添加</p>
                        </CardBody>
                    </Card>
                )}

                {/* 编辑/新增模态框 */}
                <Modal isOpen={isOpen} onClose={onClose} size="2xl">
                    <ModalContent>
                        <ModalHeader>{editingService ? '编辑服务' : '添加服务'}</ModalHeader>
                        <ModalBody>
                            <div className="space-y-4">
                                <Input
                                    label="服务名称"
                                    placeholder="如: 校园网登录"
                                    value={formData.title}
                                    onValueChange={(value) =>
                                        setFormData({ ...formData, title: value })
                                    }
                                />
                                <Input
                                    label="链接地址"
                                    placeholder="如: /food 或 https://example.com"
                                    value={formData.href}
                                    onValueChange={(value) =>
                                        setFormData({ ...formData, href: value })
                                    }
                                />
                                <Input
                                    label="图标名称"
                                    placeholder="如: Wifi (Lucide 图标名)"
                                    value={formData.icon}
                                    onValueChange={(value) =>
                                        setFormData({ ...formData, icon: value })
                                    }
                                />
                                <Textarea
                                    label="服务描述"
                                    placeholder="简短描述服务内容"
                                    value={formData.description}
                                    onValueChange={(value) =>
                                        setFormData({ ...formData, description: value })
                                    }
                                />
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-default-600">颜色</span>
                                        <Switch
                                            isSelected={useCustomColor}
                                            onValueChange={(v) => {
                                                setUseCustomColor(v);
                                                if (v) {
                                                    // 切换为自定义HEX
                                                    if (!formData.color.startsWith('#')) {
                                                        setFormData({
                                                            ...formData,
                                                            color: '#3b82f6',
                                                        });
                                                    }
                                                } else {
                                                    // 切回预设
                                                    if (formData.color.startsWith('#')) {
                                                        setFormData({
                                                            ...formData,
                                                            color: COLOR_PRESETS[0].value,
                                                        });
                                                    }
                                                }
                                            }}
                                        >
                                            自定义HEX
                                        </Switch>
                                    </div>

                                    {useCustomColor ? (
                                        <Input
                                            type="color"
                                            label="自定义颜色"
                                            value={formData.color}
                                            onValueChange={(value) =>
                                                setFormData({ ...formData, color: value })
                                            }
                                        />
                                    ) : (
                                        <div className="grid grid-cols-3 gap-2">
                                            {COLOR_PRESETS.map((p) => (
                                                <button
                                                    key={p.value}
                                                    type="button"
                                                    className={`h-10 rounded-lg px-2 text-sm ${p.value} ring-2 transition-all ${formData.color === p.value ? 'ring-primary' : 'ring-transparent'}`}
                                                    onClick={() =>
                                                        setFormData({ ...formData, color: p.value })
                                                    }
                                                    title={p.label}
                                                >
                                                    {p.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="flex gap-4">
                                    <Switch
                                        isSelected={formData.isComingSoon}
                                        onValueChange={(value) =>
                                            setFormData({ ...formData, isComingSoon: value })
                                        }
                                    >
                                        即将开放
                                    </Switch>
                                    <Switch
                                        isSelected={formData.isExternal}
                                        onValueChange={(value) =>
                                            setFormData({ ...formData, isExternal: value })
                                        }
                                    >
                                        外部链接
                                    </Switch>
                                </div>
                            </div>
                        </ModalBody>
                        <ModalFooter>
                            <Button variant="light" onPress={onClose}>
                                取消
                            </Button>
                            <Button color="primary" onPress={handleSubmit}>
                                {editingService ? '保存' : '添加'}
                            </Button>
                        </ModalFooter>
                    </ModalContent>
                </Modal>
                <Toaster richColors position="top-center" />
            </div>
        </AdminGuard>
    );
}
