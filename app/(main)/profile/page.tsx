'use client';

import { useState, useEffect } from 'react';
import { Card, CardBody, CardHeader, Input, Button, Avatar } from '@heroui/react';
import { User, Phone, GraduationCap, BookOpen, Key, Save } from 'lucide-react';
import { toast } from 'sonner';

import { userService } from '@/services/user';
import { BlackCardBadge } from '@/components/common/black-card-badge';
import { useAuth } from '@/hooks/useAuth';

export default function ProfilePage() {
    const { user: authUser, refreshUser } = useAuth();
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [profileForm, setProfileForm] = useState({
        name: '',
        phone: '',
        major: '',
        grade: '',
    });

    const [passwordForm, setPasswordForm] = useState({
        oldPassword: '',
        newPassword: '',
        confirmPassword: '',
    });

    useEffect(() => {
        fetchUserInfo();
    }, []);

    const fetchUserInfo = async () => {
        setLoading(true);
        try {
            const response = await userService.getCurrentUser();
            if (response.status === 'success' && response.data) {
                const userData = response.data;
                setUser(userData);
                setProfileForm({
                    name: userData.name || '',
                    phone: userData.phone || '',
                    major: userData.major || '',
                    grade: userData.grade?.toString() || '',
                });
            }
        } catch (error) {
            toast.error('获取用户信息失败');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateProfile = async () => {
        setSaving(true);
        try {
            const response = await userService.updateProfile({
                name: profileForm.name,
                phone: profileForm.phone,
                major: profileForm.major,
                grade: parseInt(profileForm.grade),
            });

            if (response.status === 'success') {
                toast.success('个人信息更新成功');
                await fetchUserInfo();
                await refreshUser();
            } else {
                toast.error(response.message || '更新失败');
            }
        } catch (error) {
            toast.error('更新个人信息失败');
        } finally {
            setSaving(false);
        }
    };

    const handleChangePassword = async () => {
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            toast.error('两次输入的新密码不一致');
            return;
        }

        if (passwordForm.newPassword.length < 6) {
            toast.error('新密码长度不能少于6位');
            return;
        }

        setSaving(true);
        try {
            const response = await userService.changePassword(
                passwordForm.oldPassword,
                passwordForm.newPassword
            );

            if (response.status === 'success') {
                toast.success('密码修改成功');
                setPasswordForm({
                    oldPassword: '',
                    newPassword: '',
                    confirmPassword: '',
                });
            } else {
                toast.error(response.message || '修改失败');
            }
        } catch (error) {
            toast.error('修改密码失败');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="container mx-auto px-4 py-8">
                <div className="max-w-4xl mx-auto">
                    <p className="text-center">加载中...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="max-w-4xl mx-auto space-y-6">
                <h1 className="text-3xl font-bold">个人中心</h1>

                {/* 用户信息卡片 */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-4 w-full">
                            <Avatar src={user?.avatar} className="w-20 h-20" name={user?.name} />
                            <div className="flex-1">
                                <div className="flex items-center gap-3">
                                    <h2 className="text-2xl font-bold">{user?.name}</h2>
                                    <BlackCardBadge isBlackCard={user?.isBlackCard} />
                                </div>
                                <p className="text-default-500">学号：{user?.studentId}</p>
                                <p className="text-default-500 text-sm">用户名：{user?.user}</p>
                            </div>
                        </div>
                    </CardHeader>
                </Card>

                {/* 编辑个人信息 */}
                <Card>
                    <CardHeader>
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                            <User className="w-5 h-5" />
                            个人信息
                        </h3>
                    </CardHeader>
                    <CardBody className="space-y-4">
                        <Input
                            label="姓名"
                            value={profileForm.name}
                            onChange={(e) =>
                                setProfileForm({ ...profileForm, name: e.target.value })
                            }
                            startContent={<User className="w-4 h-4" />}
                        />
                        <Input
                            label="电话"
                            value={profileForm.phone}
                            onChange={(e) =>
                                setProfileForm({ ...profileForm, phone: e.target.value })
                            }
                            startContent={<Phone className="w-4 h-4" />}
                        />
                        <Input
                            label="专业"
                            value={profileForm.major}
                            onChange={(e) =>
                                setProfileForm({ ...profileForm, major: e.target.value })
                            }
                            startContent={<BookOpen className="w-4 h-4" />}
                        />
                        <Input
                            label="年级"
                            type="number"
                            value={profileForm.grade}
                            onChange={(e) =>
                                setProfileForm({ ...profileForm, grade: e.target.value })
                            }
                            startContent={<GraduationCap className="w-4 h-4" />}
                        />
                        <Button
                            color="primary"
                            onPress={handleUpdateProfile}
                            isLoading={saving}
                            startContent={<Save className="w-4 h-4" />}
                        >
                            保存修改
                        </Button>
                    </CardBody>
                </Card>

                {/* 修改密码 */}
                <Card>
                    <CardHeader>
                        <h3 className="text-xl font-semibold flex items-center gap-2">
                            <Key className="w-5 h-5" />
                            修改密码
                        </h3>
                    </CardHeader>
                    <CardBody className="space-y-4">
                        <Input
                            label="原密码"
                            type="password"
                            value={passwordForm.oldPassword}
                            onChange={(e) =>
                                setPasswordForm({
                                    ...passwordForm,
                                    oldPassword: e.target.value,
                                })
                            }
                        />
                        <Input
                            label="新密码"
                            type="password"
                            value={passwordForm.newPassword}
                            onChange={(e) =>
                                setPasswordForm({
                                    ...passwordForm,
                                    newPassword: e.target.value,
                                })
                            }
                        />
                        <Input
                            label="确认新密码"
                            type="password"
                            value={passwordForm.confirmPassword}
                            onChange={(e) =>
                                setPasswordForm({
                                    ...passwordForm,
                                    confirmPassword: e.target.value,
                                })
                            }
                        />
                        <Button
                            color="primary"
                            onPress={handleChangePassword}
                            isLoading={saving}
                            startContent={<Key className="w-4 h-4" />}
                        >
                            修改密码
                        </Button>
                    </CardBody>
                </Card>

                {/* 黑卡信息（如果有） */}
                {user?.isBlackCard && (
                    <Card className="bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-950 dark:to-orange-950">
                        <CardHeader>
                            <h3 className="text-xl font-semibold flex items-center gap-2">
                                <span className="text-2xl">👑</span>
                                黑卡会员
                            </h3>
                        </CardHeader>
                        <CardBody className="space-y-2">
                            <div className="flex justify-between">
                                <span className="text-default-600">激活时间：</span>
                                <span className="font-medium">
                                    {user.blackCardActivatedAt
                                        ? new Date(user.blackCardActivatedAt).toLocaleDateString(
                                              'zh-CN'
                                          )
                                        : '-'}
                                </span>
                            </div>
                        </CardBody>
                    </Card>
                )}
            </div>
        </div>
    );
}
