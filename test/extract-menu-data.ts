#!/usr/bin/env bun

/**
 * 从 backup 文件中提取餐厅的 id、name 和 menuText 数据
 * 使用方式: bun run test/extract-menu-data.ts
 */

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'fs';
import { join } from 'path';

interface Restaurant {
    id: string;
    name: string;
    menuText?: string;
}

interface BackupData {
    restaurants: Restaurant[];
    [key: string]: any;
}

interface ExtractedData {
    id: string;
    name: string;
    menuText: string;
}

function findLatestBackup(): string | null {
    const backupDir = join(__dirname, '..', 'backup');

    if (!existsSync(backupDir)) {
        console.error('❌ backup 目录不存在');
        return null;
    }

    const files = readdirSync(backupDir);
    const backupFolders = files.filter(
        (file) =>
            file.startsWith('backup_') &&
            !file.endsWith('.zip') &&
            existsSync(join(backupDir, file, 'data.json'))
    );

    if (backupFolders.length === 0) {
        console.error('❌ 没有找到 backup 文件夹');
        return null;
    }

    // 按日期排序,获取最新的
    backupFolders.sort().reverse();
    return join(backupDir, backupFolders[0], 'data.json');
}

function extractMenuData(backupFilePath: string): ExtractedData[] {
    console.log(`📂 正在读取文件: ${backupFilePath}`);

    if (!existsSync(backupFilePath)) {
        throw new Error(`文件不存在: ${backupFilePath}`);
    }

    const rawData = readFileSync(backupFilePath, 'utf-8');
    const data: BackupData = JSON.parse(rawData);

    if (!data.restaurants || !Array.isArray(data.restaurants)) {
        throw new Error('backup 文件中没有 restaurants 数据');
    }

    console.log(`📊 找到 ${data.restaurants.length} 个餐厅`);

    const extracted: ExtractedData[] = data.restaurants.map((restaurant) => ({
        id: restaurant.id,
        name: restaurant.name,
        menuText: restaurant.menuText || '',
    }));

    // 统计有菜单文本的餐厅数量
    const withMenuText = extracted.filter((item) => item.menuText.trim() !== '');
    console.log(`✅ 其中 ${withMenuText.length} 个餐厅有菜单文本`);

    return extracted;
}

function main() {
    try {
        // 查找最新的 backup 文件
        const backupFilePath = findLatestBackup();

        if (!backupFilePath) {
            console.error('❌ 无法找到 backup 文件');
            process.exit(1);
        }

        // 提取数据
        const extractedData = extractMenuData(backupFilePath);

        // 保存到 test 目录
        const outputPath = join(__dirname, 'extracted-menu-data.json');
        writeFileSync(outputPath, JSON.stringify(extractedData, null, 2), 'utf-8');

        console.log(`\n✨ 数据提取成功!`);
        console.log(`📁 输出文件: ${outputPath}`);
        console.log(`📝 共提取 ${extractedData.length} 条记录`);
    } catch (error) {
        console.error('❌ 提取失败:', error);
        process.exit(1);
    }
}

main();
