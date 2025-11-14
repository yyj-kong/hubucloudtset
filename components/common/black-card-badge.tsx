'use client';

import { Chip } from '@heroui/react';
import { Crown } from 'lucide-react';

interface BlackCardBadgeProps {
    isBlackCard: boolean;
    size?: 'sm' | 'md' | 'lg';
}

export function BlackCardBadge({ isBlackCard, size = 'sm' }: BlackCardBadgeProps) {
    if (!isBlackCard) {
        return null;
    }

    return (
        <Chip
            startContent={<Crown className="w-3 h-3" />}
            color="warning"
            size={size}
            variant="flat"
        >
            黑卡会员
        </Chip>
    );
}
