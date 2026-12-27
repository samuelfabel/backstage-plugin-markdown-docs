import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';

describe('MyST, Quarto, galleries, responsive images, and media embeds', () => {
  it('renders MyST targets, roles, Quarto references, divs, and bare citations', () => {
    const content = [
      '(sec-intro)=',
      '## Introduction',
      '',
      'See {ref}`the intro <sec-intro>` and {ref}`sec-intro`.',
      '',
      'Quarto refs: @sec-intro, @fig-chart, @tbl-data, and @missing.',
      '',
      '![Chart](chart.png){#fig-chart}',
      '',
      '| A | B |',
      '| - | - |',
      '| 1 | 2 |',
      '',
      '{: #tbl-data }',
      '',
      '::: {.columns #layout}',
      'Column **one**.',
      ':::',
      '',
      '@doe2020 says so.',
      '',
      '/// bibliography',
      '[@doe2020]: Doe, J. 2020.',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const heading = container.querySelector('h2');
    expect(heading?.textContent).toBe('Introduction');
    expect(heading?.getAttribute('id')).toBe('sec-intro');

    const refs = Array.from(
      container.querySelectorAll('a.markdown-docs-xref'),
    );
    const byText = (text: string) =>
      refs.find(link => link.textContent === text)!;
    expect(byText('the intro').getAttribute('href')).toBe('#sec-intro');
    expect(byText('sec-intro').getAttribute('href')).toBe('#sec-intro');
    expect(byText('Section 1').getAttribute('href')).toBe('#sec-intro');
    expect(byText('Figure 1').getAttribute('href')).toBe('#fig-chart');
    expect(byText('Table 1').getAttribute('href')).toBe('#tbl-data');
    expect(container.textContent).toContain('@missing');

    const columns = container.querySelector('div.columns');
    expect(columns?.getAttribute('id')).toBe('layout');
    expect(columns?.querySelector('strong')?.textContent).toBe('one');

    const citation = container.querySelector('.markdown-docs-citation a');
    expect(citation?.getAttribute('href')).toBe(
      '#markdown-docs-cite-doe2020',
    );
    expect(citation?.textContent).toBe('[1]');
  });

  it('adds image attributes, lazy loading, responsive attributes, and galleries', () => {
    const content = [
      '![Responsive](pic.png){#fig-pic .rounded width=640 srcset="pic-480.png 480w, pic-960.png 960w" sizes="(max-width: 600px) 480px, 640px"}',
      '',
      '![Eager](eager.png){loading=eager}',
      '',
      '::: {.gallery}',
      '![First](one.png)',
      '',
      '![Second](two.png)',
      ':::',
      '',
      '/// gallery | Photos',
      '![Sunset](sunset.jpg)',
      '',
      '![Beach](beach.jpg)',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const responsive = container.querySelector('img#fig-pic');
    expect(responsive).not.toBeNull();
    expect(responsive?.classList.contains('rounded')).toBe(true);
    expect(responsive?.getAttribute('width')).toBe('640');
    expect(responsive?.getAttribute('srcset')).toBe(
      'pic-480.png 480w, pic-960.png 960w',
    );
    expect(responsive?.getAttribute('sizes')).toBe(
      '(max-width: 600px) 480px, 640px',
    );
    expect(responsive?.getAttribute('loading')).toBe('lazy');
    expect(responsive?.getAttribute('decoding')).toBe('async');

    const eager = container.querySelector('img[alt="Eager"]');
    expect(eager?.getAttribute('loading')).toBe('eager');

    const galleries = Array.from(
      container.querySelectorAll('.markdown-docs-gallery'),
    );
    expect(galleries).toHaveLength(2);
    expect(
      galleries[0].querySelectorAll('figure.markdown-docs-gallery-item'),
    ).toHaveLength(2);
    expect(
      galleries[1].querySelector('.markdown-docs-gallery-title')?.textContent,
    ).toBe('Photos');
    expect(
      galleries[1].querySelectorAll('figure.markdown-docs-gallery-item'),
    ).toHaveLength(2);
    expect(
      galleries[1].querySelector('figcaption')?.textContent,
    ).toBe('Sunset');
    expect(
      galleries[1].querySelector('img')?.getAttribute('loading'),
    ).toBe('lazy');
  });

  it('embeds iframes, video, audio, SVG, YouTube, and Vimeo content', () => {
    const content = [
      '```iframe',
      'https://example.com/embed',
      '```',
      '',
      '```video',
      'https://example.com/clip.mp4',
      '```',
      '',
      '```audio',
      'https://example.com/sound.mp3',
      '```',
      '',
      '```svg',
      '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/><script>alert(1)</script></svg>',
      '```',
      '',
      'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      '',
      '```vimeo',
      'https://vimeo.com/123456',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const iframe = container.querySelector(
      '.markdown-docs-iframe iframe',
    );
    expect(iframe?.getAttribute('src')).toBe('https://example.com/embed');
    expect(iframe?.getAttribute('loading')).toBe('lazy');

    const video = container.querySelector('.markdown-docs-video video');
    expect(video?.getAttribute('src')).toBe('https://example.com/clip.mp4');
    expect(video?.hasAttribute('controls')).toBe(true);

    const audio = container.querySelector('.markdown-docs-audio audio');
    expect(audio?.getAttribute('src')).toBe('https://example.com/sound.mp3');
    expect(audio?.hasAttribute('controls')).toBe(true);

    const svg = container.querySelector('.markdown-docs-svg svg');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('viewBox')).toBe('0 0 10 10');
    expect(svg?.querySelector('circle')?.getAttribute('r')).toBe('4');
    expect(svg?.querySelector('script')).toBeNull();

    const youtube = container.querySelector('.markdown-docs-youtube iframe');
    expect(youtube?.getAttribute('src')).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    );
    expect(youtube?.getAttribute('loading')).toBe('lazy');

    const vimeo = container.querySelector('.markdown-docs-vimeo iframe');
    expect(vimeo?.getAttribute('src')).toBe(
      'https://player.vimeo.com/video/123456',
    );
  });
});
