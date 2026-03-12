// src/shared/components/Icon.tsx
import React from 'react';
import Icon from '@mdi/react';
import type { IconProps } from '@mdi/react/dist/IconProps';

interface CustomIconProps extends Partial<IconProps> {
  path: string;
  size?: number | string;
  color?: string;
}

export const AppIcon: React.FC<CustomIconProps> = ({ path, size = 1, color = 'currentColor', ...rest }) => {
  return <Icon path={path} size={size} color={color} {...rest} />;
};