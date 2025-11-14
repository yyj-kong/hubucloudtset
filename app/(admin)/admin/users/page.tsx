'use client';

import { useState, useEffect } from 'react';
import {
    Button,
    Input,
    Select,
    SelectItem,
    Modal,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    useDisclosure,
    Chip,
    Dropdown,
    DropdownTrigger,
    DropdownMenu,
    DropdownItem,
    Switch,
} from '@heroui/react';
import { Search, UserPlus, MoreVertical, Shield, Key, Trash2, Crown, Filter } from 'lucide-react';
import { toast } from 'sonner';

import { adminService } from '@/services/admin';
import { PracticalDataTable } from '@/components/common/practical-data-table';
import { BlackCardBadge } from '@/components/common/black-card-badge';
import { AdminGuard } from '@/components/common/admin-guard';
import AdminLayout from '@/components/layouts/admin-layout';
import { useAdmin } from '@/hooks/use-admin';

export default function UsersPage() {
    return (
        <AdminGuard>
            <UsersPageWithLayout />
        </AdminGuard>
    );
}

function UsersPageWithLayout() {
    const { user, adminStats, logout } = useAdmin();

    return (
        <AdminLayout user={user || undefined} adminStats={adminStats} onLogout={logout}>
            <UsersManagement />
        </AdminLayout>
    );
}

function UsersManagement() {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState({
        name: '',
        role: '',
        grade: '',
        major: '',
        isBlackCard: '',
        studentId: '',
    });

    const { isOpen: isCreateOpen, onOpen: onCreateOpen, onClose: onCreateClose } = useDisclosure();
    const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();
    const {
        isOpen: isBlackCardOpen,
        onOpen: onBlackCardOpen,
        onClose: onBlackCardClose,
    } = useDisclosure();
    const { isOpen: isRoleOpen, onOpen: onRoleOpen, onClose: onRoleClose } = useDisclosure();
    const { isOpen: isFilterOpen, onOpen: onFilterOpen, onClose: onFilterClose } = useDisclosure();

    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [createFormData, setCreateFormData] = useState({
        user: '',
        name: '',
        studentId: '',
        phone: '',
        major: '',
        grade: '',
    });
    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        major: '',
        grade: '',
    });
    const [blackCardData, setBlackCardData] = useState({
        isBlackCard: false,
    });
    const [selectedRole, setSelectedRole] = useState('USER');

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const params: any = {};
            if (filters.name) params.name = filters.name;
            if (filters.role) params.role = filters.role;
            if (filters.grade) params.grade = parseInt(filters.grade);
            if (filters.major) params.major = filters.major;
            if (filters.isBlackCard) params.isBlackCard = filters.isBlackCard === 'true';
            if (filters.studentId) params.studentId = filters.studentId;

            const response = await adminService.getUsers(params);
            if (response.status === 'success' && response.data) {
                setUsers(response.data.users || []);
            } else {
                console.error('获取用户列表失败:', response);
                toast.error(response.message || '获取用户列表失败');
            }
        } catch (error) {
            toast.error('获取用户列表失败');
        } finally {
            setLoading(false);
        }
    };

    const handleApplyFilters = () => {
        fetchUsers();
        onFilterClose();
    };

    const handleClearFilters = () => {
        setFilters({
            name: '',
            role: '',
            grade: '',
            major: '',
            isBlackCard: '',
            studentId: '',
        });
    };

    const handleCreateUser = async () => {
        if (
            !createFormData.user ||
            !createFormData.name ||
            !createFormData.studentId ||
            !createFormData.phone
        ) {
            toast.error('请填写所有必填字段');
            return;
        }

        try {
            const response = await adminService.createUser({
                user: createFormData.user,
                name: createFormData.name,
                studentId: createFormData.studentId,
                phone: createFormData.phone,
                major: createFormData.major,
                grade: createFormData.grade ? parseInt(createFormData.grade) : undefined,
            });

            if (response.status === 'success' && response.data) {
                toast.success(`用户创建成功！默认密码为：${response.data.defaultPassword}`, {
                    duration: 8000,
                });
                onCreateClose();
                setCreateFormData({
                    user: '',
                    name: '',
                    studentId: '',
                    phone: '',
                    major: '',
                    grade: '',
                });
                fetchUsers();
            } else {
                toast.error(response.message || '创建失败');
            }
        } catch (error) {
            toast.error('创建用户失败');
        }
    };

    const handleEdit = (user: any) => {
        setSelectedUser(user);
        setFormData({
            name: user.name,
            phone: user.phone,
            major: user.major,
            grade: user.grade.toString(),
        });
        onEditOpen();
    };

    const handleUpdateUser = async () => {
        if (!selectedUser) return;

        try {
            const response = await adminService.updateUser(selectedUser.id, {
                name: formData.name,
                phone: formData.phone,
                major: formData.major,
                grade: parseInt(formData.grade),
            });

            if (response.status === 'success') {
                toast.success('用户信息更新成功');
                onEditClose();
                fetchUsers();
            } else {
                toast.error(response.message || '更新失败');
            }
        } catch (error) {
            toast.error('更新用户信息失败');
        }
    };

    const handleBlackCard = (user: any) => {
        setSelectedUser(user);
        setBlackCardData({
            isBlackCard: user.isBlackCard,
        });
        onBlackCardOpen();
    };

    const handleUpdateBlackCard = async () => {
        if (!selectedUser) return;

        try {
            const response = await adminService.setBlackCard(selectedUser.id, {
                isBlackCard: blackCardData.isBlackCard,
            });

            if (response.status === 'success') {
                toast.success('黑卡状态更新成功');
                onBlackCardClose();
                fetchUsers();
            } else {
                toast.error(response.message || '更新失败');
            }
        } catch (error) {
            toast.error('更新黑卡状态失败');
        }
    };

    const handleRole = (user: any) => {
        setSelectedUser(user);
        setSelectedRole(user.role);
        onRoleOpen();
    };

    const handleUpdateRole = async () => {
        if (!selectedUser) return;

        try {
            const response = await adminService.updateUserRole(
                selectedUser.id,
                selectedRole as any
            );

            if (response.status === 'success') {
                toast.success('用户角色更新成功');
                onRoleClose();
                fetchUsers();
            } else {
                toast.error(response.message || '更新失败');
            }
        } catch (error) {
            toast.error('更新用户角色失败');
        }
    };

    const handleResetPassword = async (user: any) => {
        if (!confirm(`确定要重置用户 ${user.name} 的密码吗？`)) return;

        try {
            const response = await adminService.resetUserPassword(user.id);
            if (response.status === 'success' && response.data) {
                toast.success(`密码已重置为: ${response.data.defaultPassword}`);
            } else {
                toast.error(response.message || '重置失败');
            }
        } catch (error) {
            toast.error('重置密码失败');
        }
    };

    const handleDelete = async (user: any) => {
        if (!confirm(`确定要删除用户 ${user.name} 吗？此操作不可恢复！`)) return;

        try {
            const response = await adminService.deleteUser(user.id);
            if (response.status === 'success') {
                toast.success('用户删除成功');
                fetchUsers();
            } else {
                toast.error(response.message || '删除失败');
            }
        } catch (error) {
            toast.error('删除用户失败');
        }
    };

    const handleQuickToggleBlackCard = async (user: any, isBlackCard: boolean) => {
        try {
            const response = await adminService.setBlackCard(user.id, {
                isBlackCard,
            });

            if (response.status === 'success') {
                toast.success(isBlackCard ? '已设置为黑卡用户' : '已取消黑卡');
                fetchUsers();
            } else {
                toast.error(response.message || '操作失败');
            }
        } catch (error) {
            toast.error('更新黑卡状态失败');
        }
    };

    const getRoleColor = (role: string) => {
        switch (role) {
            case 'ADMIN':
                return 'danger';
            case 'HELPER':
                return 'warning';
            default:
                return 'default';
        }
    };

    const getRoleLabel = (role: string) => {
        switch (role) {
            case 'ADMIN':
                return '管理员';
            case 'HELPER':
                return '助手';
            default:
                return '用户';
        }
    };

    const columns = [
        {
            key: 'name',
            label: '姓名',
            render: (user: any) => (
                <div className="flex items-center gap-2">
                    <span>{user.name}</span>
                    <BlackCardBadge isBlackCard={user.isBlackCard} />
                </div>
            ),
        },
        { key: 'studentId', label: '学号' },
        { key: 'phone', label: '电话' },
        { key: 'major', label: '专业' },
        { key: 'grade', label: '年级' },
        {
            key: 'role',
            label: '角色',
            render: (user: any) => (
                <Chip color={getRoleColor(user.role)} size="sm" variant="flat">
                    {getRoleLabel(user.role)}
                </Chip>
            ),
        },
        {
            key: 'blackCard',
            label: '黑卡',
            render: (user: any) => (
                <Switch
                    size="sm"
                    isSelected={user.isBlackCard}
                    onValueChange={(checked) => handleQuickToggleBlackCard(user, checked)}
                    color="warning"
                />
            ),
        },
        {
            key: 'actions',
            label: '操作',
            render: (user: any) => (
                <Dropdown>
                    <DropdownTrigger>
                        <Button isIconOnly size="sm" variant="light">
                            <MoreVertical className="w-4 h-4" />
                        </Button>
                    </DropdownTrigger>
                    <DropdownMenu aria-label="用户操作">
                        <DropdownItem
                            key="edit"
                            onPress={() => handleEdit(user)}
                            startContent={<UserPlus className="w-4 h-4" />}
                        >
                            编辑信息
                        </DropdownItem>
                        <DropdownItem
                            key="blackcard"
                            onPress={() => handleBlackCard(user)}
                            startContent={<Crown className="w-4 h-4" />}
                        >
                            黑卡管理
                        </DropdownItem>
                        <DropdownItem
                            key="role"
                            onPress={() => handleRole(user)}
                            startContent={<Shield className="w-4 h-4" />}
                        >
                            修改角色
                        </DropdownItem>
                        <DropdownItem
                            key="password"
                            onPress={() => handleResetPassword(user)}
                            startContent={<Key className="w-4 h-4" />}
                        >
                            重置密码
                        </DropdownItem>
                        <DropdownItem
                            key="delete"
                            onPress={() => handleDelete(user)}
                            color="danger"
                            className="text-danger"
                            startContent={<Trash2 className="w-4 h-4" />}
                        >
                            删除用户
                        </DropdownItem>
                    </DropdownMenu>
                </Dropdown>
            ),
        },
    ];

    const hasActiveFilters =
        filters.name ||
        filters.role ||
        filters.grade ||
        filters.major ||
        filters.isBlackCard ||
        filters.studentId;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h1 className="text-2xl font-bold">用户管理</h1>
                <div className="flex gap-2">
                    <Button
                        color={hasActiveFilters ? 'primary' : 'default'}
                        variant={hasActiveFilters ? 'solid' : 'flat'}
                        onPress={onFilterOpen}
                        startContent={<Filter className="w-4 h-4" />}
                    >
                        筛选{' '}
                        {hasActiveFilters && `(${Object.values(filters).filter((v) => v).length})`}
                    </Button>
                    <Button
                        color="primary"
                        onPress={onCreateOpen}
                        startContent={<UserPlus className="w-4 h-4" />}
                    >
                        创建用户
                    </Button>
                </div>
            </div>

            {/* 用户列表 */}
            <PracticalDataTable title="用户管理" columns={columns} data={users} loading={loading} />

            {/* 筛选对话框 */}
            <Modal isOpen={isFilterOpen} onClose={onFilterClose} size="2xl">
                <ModalContent>
                    <ModalHeader>筛选用户</ModalHeader>
                    <ModalBody>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                                label="姓名"
                                placeholder="搜索姓名"
                                value={filters.name}
                                onChange={(e) => setFilters({ ...filters, name: e.target.value })}
                                startContent={<Search className="w-4 h-4" />}
                            />
                            <Input
                                label="学号"
                                placeholder="搜索学号"
                                value={filters.studentId}
                                onChange={(e) =>
                                    setFilters({ ...filters, studentId: e.target.value })
                                }
                            />
                            <Input
                                label="专业"
                                placeholder="搜索专业"
                                value={filters.major}
                                onChange={(e) => setFilters({ ...filters, major: e.target.value })}
                            />
                            <Input
                                label="年级"
                                placeholder="搜索年级"
                                type="number"
                                value={filters.grade}
                                onChange={(e) => setFilters({ ...filters, grade: e.target.value })}
                            />
                            <Select
                                label="角色"
                                placeholder="选择角色"
                                selectedKeys={filters.role ? [filters.role] : []}
                                onSelectionChange={(keys) => {
                                    const value = Array.from(keys)[0] as string;
                                    setFilters({ ...filters, role: value || '' });
                                }}
                            >
                                <SelectItem key="USER">用户</SelectItem>
                                <SelectItem key="HELPER">助手</SelectItem>
                                <SelectItem key="ADMIN">管理员</SelectItem>
                            </Select>
                            <Select
                                label="黑卡状态"
                                placeholder="选择黑卡状态"
                                selectedKeys={filters.isBlackCard ? [filters.isBlackCard] : []}
                                onSelectionChange={(keys) => {
                                    const value = Array.from(keys)[0] as string;
                                    setFilters({ ...filters, isBlackCard: value || '' });
                                }}
                            >
                                <SelectItem key="true">黑卡用户</SelectItem>
                                <SelectItem key="false">普通用户</SelectItem>
                            </Select>
                        </div>
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="light" onPress={handleClearFilters}>
                            清除筛选
                        </Button>
                        <Button variant="light" onPress={onFilterClose}>
                            取消
                        </Button>
                        <Button color="primary" onPress={handleApplyFilters}>
                            应用筛选
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* 创建用户对话框 */}
            <Modal isOpen={isCreateOpen} onClose={onCreateClose} size="2xl">
                <ModalContent>
                    <ModalHeader>创建用户</ModalHeader>
                    <ModalBody>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                                label="用户名"
                                placeholder="输入用户名"
                                value={createFormData.user}
                                onChange={(e) =>
                                    setCreateFormData({ ...createFormData, user: e.target.value })
                                }
                                isRequired
                            />
                            <Input
                                label="姓名"
                                placeholder="输入姓名"
                                value={createFormData.name}
                                onChange={(e) =>
                                    setCreateFormData({ ...createFormData, name: e.target.value })
                                }
                                isRequired
                            />
                            <Input
                                label="学号"
                                placeholder="输入学号"
                                value={createFormData.studentId}
                                onChange={(e) =>
                                    setCreateFormData({
                                        ...createFormData,
                                        studentId: e.target.value,
                                    })
                                }
                                isRequired
                            />
                            <Input
                                label="电话"
                                placeholder="输入电话"
                                value={createFormData.phone}
                                onChange={(e) =>
                                    setCreateFormData({ ...createFormData, phone: e.target.value })
                                }
                                isRequired
                            />
                            <Input
                                label="专业"
                                placeholder="输入专业"
                                value={createFormData.major}
                                onChange={(e) =>
                                    setCreateFormData({ ...createFormData, major: e.target.value })
                                }
                            />
                            <Input
                                label="年级"
                                placeholder="输入年级"
                                type="number"
                                value={createFormData.grade}
                                onChange={(e) =>
                                    setCreateFormData({ ...createFormData, grade: e.target.value })
                                }
                            />
                        </div>
                        <p className="text-sm text-default-500 mt-2">
                            * 默认密码为：123456，用户创建后会显示默认密码
                        </p>
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="light" onPress={onCreateClose}>
                            取消
                        </Button>
                        <Button color="primary" onPress={handleCreateUser}>
                            创建用户
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* 编辑用户信息对话框 */}
            <Modal isOpen={isEditOpen} onClose={onEditClose}>
                <ModalContent>
                    <ModalHeader>编辑用户信息</ModalHeader>
                    <ModalBody>
                        <Input
                            label="姓名"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                        <Input
                            label="电话"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                        <Input
                            label="专业"
                            value={formData.major}
                            onChange={(e) => setFormData({ ...formData, major: e.target.value })}
                        />
                        <Input
                            label="年级"
                            type="number"
                            value={formData.grade}
                            onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                        />
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="light" onPress={onEditClose}>
                            取消
                        </Button>
                        <Button color="primary" onPress={handleUpdateUser}>
                            保存
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* 黑卡管理对话框 */}
            <Modal isOpen={isBlackCardOpen} onClose={onBlackCardClose}>
                <ModalContent>
                    <ModalHeader>黑卡管理</ModalHeader>
                    <ModalBody>
                        <Select
                            label="黑卡状态"
                            selectedKeys={[blackCardData.isBlackCard.toString()]}
                            onSelectionChange={(keys) => {
                                const value = Array.from(keys)[0] === 'true';
                                setBlackCardData({
                                    ...blackCardData,
                                    isBlackCard: value,
                                });
                            }}
                        >
                            <SelectItem key="true">黑卡用户</SelectItem>
                            <SelectItem key="false">普通用户</SelectItem>
                        </Select>
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="light" onPress={onBlackCardClose}>
                            取消
                        </Button>
                        <Button color="primary" onPress={handleUpdateBlackCard}>
                            保存
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>

            {/* 角色管理对话框 */}
            <Modal isOpen={isRoleOpen} onClose={onRoleClose}>
                <ModalContent>
                    <ModalHeader>修改用户角色</ModalHeader>
                    <ModalBody>
                        <Select
                            label="用户角色"
                            selectedKeys={[selectedRole]}
                            onSelectionChange={(keys) => {
                                const value = Array.from(keys)[0] as string;
                                setSelectedRole(value);
                            }}
                        >
                            <SelectItem key="USER">用户</SelectItem>
                            <SelectItem key="HELPER">助手</SelectItem>
                            <SelectItem key="ADMIN">管理员</SelectItem>
                        </Select>
                    </ModalBody>
                    <ModalFooter>
                        <Button variant="light" onPress={onRoleClose}>
                            取消
                        </Button>
                        <Button color="primary" onPress={handleUpdateRole}>
                            保存
                        </Button>
                    </ModalFooter>
                </ModalContent>
            </Modal>
        </div>
    );
}
