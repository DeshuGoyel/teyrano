/**
 * NEXUS AI - Design Tokens
 * Mobile-First, Accessible (WCAG 2.2 AA), Calm Neutral with Vibrant Accent
 */

export const designTokens = {
  colors: {
    // Calm neutral palette
    background: {
      primary: '#0E1110', // Deep slate dark mode base
      secondary: '#161A19',
      card: '#1D2321',
      elevated: '#262D2A',
      light: '#EEF1EF',
    },
    foreground: {
      primary: '#EEF1EF',
      secondary: '#94A3B8',
      muted: '#64748B',
      inverse: '#0E1110',
    },
    // Single vivid accent: Electric Indigo
    accent: {
      DEFAULT: '#3FBF94',
      hover: '#1E7F62',
      light: 'rgba(99, 102, 241, 0.15)',
      glow: 'rgba(99, 102, 241, 0.35)',
    },
    // Semantic feedback
    status: {
      success: '#10B981', // Emerald
      warning: '#F59E0B', // Amber
      error: '#EF4444',   // Rose
      info: '#2AA37F',    // Sky
      neutral: '#6B7280', // Slate
    },
    // Role Badges
    roles: {
      owner: '#2AA37F',   // Purple
      editor: '#2AA37F',  // Blue
      viewer: '#10B981',  // Emerald
    },
    border: {
      subtle: 'rgba(255, 255, 255, 0.08)',
      focus: '#3FBF94',
    },
  },
  typography: {
    fontFamily: {
      sans: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      mono: 'JetBrains Mono, Menlo, Monaco, Consolas, monospace',
    },
    fontSize: {
      xs: '0.75rem',    // 12px
      sm: '0.875rem',   // 14px
      base: '1rem',      // 16px (Mobile default)
      lg: '1.125rem',   // 18px
      xl: '1.25rem',    // 20px
      '2xl': '1.5rem',  // 24px
      '3xl': '1.875rem',// 30px
    },
    lineHeight: {
      tight: '1.25',
      normal: '1.5',
      relaxed: '1.625',
    },
  },
  spacing: {
    1: '0.25rem', // 4px
    2: '0.5rem',  // 8px
    3: '0.75rem', // 12px
    4: '1rem',    // 16px
    6: '1.5rem',  // 24px
    8: '2rem',    // 32px
    12: '3rem',   // 48px
  },
  borderRadius: {
    sm: '0.375rem', // 6px
    md: '0.5rem',   // 8px
    lg: '0.75rem',  // 12px
    xl: '1rem',     // 16px
    full: '9999px',
  },
  touchTarget: {
    minHeight: '44px',
    minWidth: '44px',
  },
  shadows: {
    card: '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -2px rgba(0, 0, 0, 0.3)',
    elevated: '0 10px 15px -3px rgba(0, 0, 0, 0.4), 0 4px 6px -4px rgba(0, 0, 0, 0.4)',
    glow: '0 0 20px rgba(99, 102, 241, 0.35)',
  },
  transitions: {
    default: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    smooth: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
  },
} as const;

export type DesignTokens = typeof designTokens;
