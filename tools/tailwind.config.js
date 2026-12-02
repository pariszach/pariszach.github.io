/* Used only to rebuild tailwind.css (see README.md). Not loaded by the website. */
module.exports = Object.assign({ content: ['../*.html', '../*.js'] }, {
  theme: {
    extend: {
      colors: {
        canvas: 'var(--color-canvas)',
        surface: 'var(--color-surface)',
        soft: 'var(--color-soft)',
        line: 'var(--color-line)',
        ink: 'var(--color-ink)',
        'ink-soft': 'var(--color-ink-soft)',
        'ink-faint': 'var(--color-ink-faint)',
        accent: 'var(--color-accent)',
        'accent-deep': 'var(--color-accent-deep)',
        'accent-tint': 'var(--color-accent-tint)',
        action: 'var(--color-action)',
        'action-hover': 'var(--color-action-hover)',
        sage: 'var(--color-sage)',
        'sage-deep': 'var(--color-sage-deep)',
        'sage-tint': 'var(--color-sage-tint)',
        butter: 'var(--color-butter)',
        'butter-tint': 'var(--color-butter-tint)',
        panel: 'var(--color-panel)',
        'panel-text': 'var(--color-panel-text)'
      },
      fontFamily: {
        heading: ['Fraunces', 'Georgia', 'serif'],
        body: ['Figtree', 'system-ui', '-apple-system', 'sans-serif']
      },
      borderRadius: {
        md: '16px',
        lg: '24px',
        pill: '999px'
      },
      boxShadow: {
        sm: '0 1px 2px rgb(60 40 20 / 0.06)',
        md: '0 8px 24px rgb(60 40 20 / 0.08)',
        lg: '0 18px 48px rgb(60 40 20 / 0.12)'
      },
      transitionTimingFunction: {
        soft: 'cubic-bezier(0.22, 0.61, 0.36, 1)'
      },
      maxWidth: {
        site: '70rem'
      }
    }
  }
});
