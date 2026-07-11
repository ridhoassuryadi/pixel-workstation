'use client';

import React from 'react';
import {
  PxlKitIcon,
  AnimatedPxlKitIcon,
  type AnyIcon,
  type AnimatedPxlKitData,
  isAnimatedIcon,
} from '@pxlkit/core';

interface AutoPxlIconProps {
  icon: AnyIcon;
  size?: number;
  appearance?: 'solid' | 'palette';
  color?: string;
  className?: string;
}

function isAnimated(icon: AnyIcon): icon is AnimatedPxlKitData {
  return isAnimatedIcon(icon);
}

export function AutoPxlIcon({ icon, ...props }: AutoPxlIconProps) {
  if (!icon) return null;

  if (isAnimated(icon)) {
    return <AnimatedPxlKitIcon icon={icon} {...props} />;
  }

  return <PxlKitIcon icon={icon} {...props} />;
}
