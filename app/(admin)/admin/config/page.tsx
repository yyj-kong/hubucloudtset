import { redirect } from 'next/navigation';

export default function RemovedConfigPage() {
    // 配置管理已移除，重定向至口令管理
    redirect('/admin/food-password');
}
