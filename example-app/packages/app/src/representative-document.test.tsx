import { render } from '@testing-library/react';
import { MarkdownBody } from 'backstage-plugin-markdown-docs';
import { notebookToMarkdown } from '../../../../plugin/backend/src/service/notebook';

const PNG_BASE64 = 'iVBORw0KGgo=';

describe('representative document through the app rendering pipeline', () => {
  it('renders MyST, Quarto, images, galleries, and every embed type', () => {
    const content = [
      '(sec-overview)=',
      '## Overview',
      '',
      'Read {ref}`the overview <sec-overview>`, @sec-overview, @fig-chart, and @tbl-metrics.',
      '',
      '::: {.columns #layout}',
      '::: {.column width="50%"}',
      'Column **one**.',
      ':::',
      ':::',
      '',
      '![Chart](chart.png){#fig-chart .rounded width=640 height=360 srcset="chart-480.png 480w, chart-960.png 960w" sizes="(max-width: 600px) 480px, 640px"}',
      '',
      '| Metric | Value |',
      '| ------ | ----- |',
      '| Docs   | 42    |',
      '',
      '{: #tbl-metrics }',
      '',
      '/// gallery | Photos',
      '![Sunset](sunset.jpg)',
      '',
      '![Beach](beach.jpg)',
      '///',
      '',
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
      '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8"/></svg>',
      '```',
      '',
      '```youtube',
      'dQw4w9WgXcQ',
      '```',
      '',
      'https://vimeo.com/123456',
      '',
      'Quarto citation @doe2020.',
      '',
      '/// bibliography | Sources',
      '[@doe2020]: Doe, J. 2020.',
      '///',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const heading = container.querySelector('h2');
    expect(heading?.textContent).toBe('Overview');
    expect(heading?.getAttribute('id')).toBe('sec-overview');

    const links = Array.from(
      container.querySelectorAll('a.markdown-docs-xref'),
    );
    const hrefByText = (text: string) =>
      links.find(link => link.textContent === text)?.getAttribute('href');
    expect(hrefByText('the overview')).toBe('#sec-overview');
    expect(hrefByText('Section 1')).toBe('#sec-overview');
    expect(hrefByText('Figure 1')).toBe('#fig-chart');
    expect(hrefByText('Table 1')).toBe('#tbl-metrics');

    const columns = container.querySelector('div.columns#layout');
    expect(columns).not.toBeNull();
    const column = columns?.querySelector('div.column');
    expect(column?.getAttribute('width')).toBe('50%');
    expect(column?.querySelector('strong')?.textContent).toBe('one');

    const chart = container.querySelector('img#fig-chart');
    expect(chart?.getAttribute('alt')).toBe('Chart');
    expect(chart?.classList.contains('rounded')).toBe(true);
    expect(chart?.getAttribute('width')).toBe('640');
    expect(chart?.getAttribute('height')).toBe('360');
    expect(chart?.getAttribute('srcset')).toBe(
      'chart-480.png 480w, chart-960.png 960w',
    );
    expect(chart?.getAttribute('sizes')).toBe(
      '(max-width: 600px) 480px, 640px',
    );
    expect(chart?.getAttribute('loading')).toBe('lazy');
    expect(chart?.getAttribute('decoding')).toBe('async');

    const gallery = container.querySelector('.markdown-docs-gallery');
    expect(gallery?.querySelector('.markdown-docs-gallery-title')?.textContent).toBe(
      'Photos',
    );
    const figures = Array.from(
      gallery?.querySelectorAll('figure.markdown-docs-gallery-item') ?? [],
    );
    expect(figures).toHaveLength(2);
    expect(figures[0].querySelector('figcaption')?.textContent).toBe('Sunset');
    expect(figures[1].querySelector('figcaption')?.textContent).toBe('Beach');
    expect(figures[0].querySelector('img')?.getAttribute('loading')).toBe(
      'lazy',
    );

    const iframe = container.querySelector('.markdown-docs-iframe iframe');
    expect(iframe?.getAttribute('src')).toBe('https://example.com/embed');
    expect(iframe?.getAttribute('loading')).toBe('lazy');

    const video = container.querySelector('.markdown-docs-video video');
    expect(video?.getAttribute('src')).toBe('https://example.com/clip.mp4');
    expect(video?.hasAttribute('controls')).toBe(true);

    const audio = container.querySelector('.markdown-docs-audio audio');
    expect(audio?.getAttribute('src')).toBe('https://example.com/sound.mp3');
    expect(audio?.hasAttribute('controls')).toBe(true);

    const svg = container.querySelector('.markdown-docs-svg svg');
    expect(svg?.getAttribute('viewBox')).toBe('0 0 20 20');
    expect(svg?.querySelector('circle')?.getAttribute('r')).toBe('8');
    expect(svg?.querySelector('script')).toBeNull();

    const youtube = container.querySelector('.markdown-docs-youtube iframe');
    expect(youtube?.getAttribute('src')).toBe(
      'https://www.youtube.com/embed/dQw4w9WgXcQ',
    );

    const vimeo = container.querySelector('.markdown-docs-vimeo iframe');
    expect(vimeo?.getAttribute('src')).toBe(
      'https://player.vimeo.com/video/123456',
    );

    const citation = container.querySelector('.markdown-docs-citation a');
    expect(citation?.getAttribute('href')).toBe('#markdown-docs-cite-doe2020');
    expect(citation?.textContent).toBe('[1]');
  });

  it('renders a Jupyter notebook with cell attachments', () => {
    const notebook = JSON.stringify({
      cells: [
        {
          cell_type: 'markdown',
          source: ['# Notebook\n', '\n', 'See **docs**.\n'],
        },
        { cell_type: 'code', source: 'print("secret code")' },
        {
          cell_type: 'markdown',
          source: ['Image:\n', '\n', '![Logo](attachment:logo.png)\n'],
          attachments: {
            'logo.png': { 'image/png': PNG_BASE64 },
          },
        },
      ],
    });

    const { container } = render(
      <MarkdownBody content={notebookToMarkdown(notebook)} />,
    );

    expect(container.querySelector('h1')?.textContent).toBe('Notebook');
    expect(container.querySelector('p strong')?.textContent).toBe('docs');
    expect(container.textContent).not.toContain('secret code');
    const image = container.querySelector('img');
    expect(image?.getAttribute('src')).toBe(
      `data:image/png;base64,${PNG_BASE64}`,
    );
    expect(image?.getAttribute('alt')).toBe('Logo');
    expect(image?.getAttribute('loading')).toBe('lazy');
  });

  it('strips scripts and event handlers from embeds and attributes', () => {
    const content = [
      '![Bad](x.png){#bad onerror=alert(1) style="background:url(javascript:alert(1))"}',
      '',
      '::: {.payload onmouseover=alert(1) style="color:red"}',
      'Safe text.',
      ':::',
      '',
      '<iframe src="data:text/html,<script>alert(1)</script>" onload="alert(1)" srcdoc="<script>alert(2)</script>"></iframe>',
      '',
      '<iframe src="javascript:alert(3)" title="bad"></iframe>',
      '',
      '<video src="data:video/mp4;base64,AAAA" poster="javascript:alert(4)" onerror="alert(5)"></video>',
      '',
      '<img src="ok.png" onerror="alert(6)" style="width:100px">',
      '',
      '<a href="javascript:alert(7)">bad link</a>',
      '',
      '```iframe',
      'javascript:alert(8)',
      '```',
      '',
      '```video',
      'data:video/mp4;base64,AAAA',
      '```',
      '',
      '```audio',
      'javascript:alert(9)',
      '```',
      '',
      '```svg',
      '<svg viewBox="0 0 10 10" onload="alert(10)"><script>alert(11)</script><a href="javascript:alert(12)"><circle cx="5" cy="5" r="4" onclick="alert(13)"/></a></svg>',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelectorAll('script')).toHaveLength(0);
    expect(container.querySelectorAll('iframe')).toHaveLength(0);
    expect(container.querySelectorAll('video')).toHaveLength(0);
    expect(container.querySelector('.markdown-docs-iframe')).toBeNull();
    expect(container.querySelector('.markdown-docs-video')).toBeNull();
    expect(container.querySelector('.markdown-docs-audio')).toBeNull();

    for (const element of Array.from(container.querySelectorAll('*'))) {
      for (const attr of Array.from(element.attributes)) {
        const name = attr.name.toLowerCase();
        const tag = element.tagName.toLowerCase();
        expect(name.startsWith('on')).toBe(false);
        expect(name).not.toBe('style');
        expect(name).not.toBe('srcdoc');
        if (['src', 'href', 'poster'].includes(name) && tag !== 'img') {
          expect(attr.value).not.toMatch(/^\s*(javascript|data|vbscript):/i);
        }
      }
    }

    const badImage = container.querySelector('img#bad');
    expect(badImage).not.toBeNull();
    expect(badImage?.getAttribute('src')).toBe('x.png');

    const payload = container.querySelector('div.payload');
    expect(payload?.textContent).toContain('Safe text.');

    const svg = container.querySelector('.markdown-docs-svg svg');
    expect(svg).not.toBeNull();
    expect(svg?.querySelector('script')).toBeNull();
    expect(svg?.getAttribute('onload')).toBeNull();
    expect(svg?.querySelector('circle')?.getAttribute('onclick')).toBeNull();
    expect(container.innerHTML).not.toMatch(/<script/i);
  });

  it('rejects relative and protocol-relative iframe URLs and sandboxes raw iframes', () => {
    const content = [
      '<iframe src="/relative.html" title="relative"></iframe>',
      '',
      '<iframe src="./relative.html" title="dot relative"></iframe>',
      '',
      '<iframe src="//evil.example/frame" title="protocol relative"></iframe>',
      '',
      '<iframe src="\\\\evil.example/frame" title="backslash"></iframe>',
      '',
      '<iframe src="https://trusted.example/frame" title="trusted" sandbox="allow-scripts allow-same-origin"></iframe>',
      '',
      '```iframe',
      '/relative.html',
      '```',
      '',
      '```iframe',
      '//evil.example/frame',
      '```',
      '',
      '```iframe',
      'https://trusted.example/embed',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const frames = Array.from(container.querySelectorAll('iframe'));
    expect(frames).toHaveLength(2);
    for (const frame of frames) {
      const src = frame.getAttribute('src') ?? '';
      expect(src).toMatch(/^https:\/\//);
      expect(src).not.toMatch(/^(\/|\.\/|\/\/)/);
      expect(src).not.toContain('\\');
    }

    const raw = frames.find(
      frame => frame.getAttribute('title') === 'trusted',
    );
    expect(raw?.getAttribute('src')).toBe('https://trusted.example/frame');
    expect(raw?.getAttribute('sandbox')).toBe('');
    expect(raw?.getAttribute('loading')).toBe('lazy');

    const generated = frames.find(
      frame => frame.getAttribute('title') === 'Embedded content',
    );
    expect(generated?.getAttribute('src')).toBe(
      'https://trusted.example/embed',
    );
    expect(generated?.getAttribute('sandbox')).toBeNull();

    const codeBlocks = Array.from(container.querySelectorAll('pre code'));
    expect(
      codeBlocks.some(code => code.textContent?.includes('/relative.html')),
    ).toBe(true);
    expect(
      codeBlocks.some(code =>
        code.textContent?.includes('//evil.example/frame'),
      ),
    ).toBe(true);
  });

  it('rejects protocol-relative media URLs and strips unsafe posters', () => {
    const content = [
      '<video src="//evil.example/clip.mp4"></video>',
      '',
      '<video src="https://trusted.example/clip.mp4" poster="//evil.example/poster.png"></video>',
      '',
      '```video',
      '//evil.example/clip.mp4',
      '```',
      '',
      '```audio',
      '//evil.example/sound.mp3',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const videos = Array.from(container.querySelectorAll('video'));
    expect(videos).toHaveLength(1);
    expect(videos[0].getAttribute('src')).toBe(
      'https://trusted.example/clip.mp4',
    );
    expect(videos[0].getAttribute('poster')).toBeNull();
    expect(container.querySelectorAll('pre code')).toHaveLength(2);
  });

  it('sanitizes a malicious markdown document and keeps legitimate content', () => {
    const content = [
      '# Safe heading',
      '',
      'Some **bold** text and a [safe link](https://example.com/page).',
      '',
      '- list item',
      '',
      'Inline math \\(a^2 + b^2\\) works.',
      '',
      '$$\\frac{1}{2}$$',
      '',
      '```js',
      'const keep = 1;',
      '```',
      '',
      '<script>alert("script")</script>',
      '<style>body { display: none }</style>',
      '<object data="https://evil.example/x.swf"></object>',
      '<embed src="https://evil.example/x.swf">',
      '',
      '<div onclick="alert(1)" onmouseover="alert(2)" style="color:red">Raw text.</div>',
      '',
      '<img src="https://example.com/ok.png" alt="ok" onerror="alert(1)">',
      '<img src="ok2.png" alt="ok2">',
      '<img src="data:image/png;base64,iVBORw0KGgo=" alt="good data">',
      '<img src="data:text/html,<script>alert(1)</script>" alt="bad data">',
      '<img src="data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+" alt="bad svg">',
      '<img src="https://example.com/ok-srcset.png" srcset="data:text/html,<script>alert(1)</script> 1x" alt="bad srcset">',
      '',
      '<a href="javascript:alert(1)">js link</a>',
      '<a href="vbscript:msgbox(1)">vb link</a>',
      '<a href="data:text/html,<script>alert(1)</script>">data link</a>',
      '',
      '![js image](javascript:alert%281%29)',
      '![vb image](vbscript:msgbox%281%29)',
      '![data image](data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==)',
      '',
      '<iframe src="//evil.example/frame"></iframe>',
      '<iframe src="\\\\evil.example/frame"></iframe>',
      '<iframe src="data:text/html,<script>alert(1)</script>"></iframe>',
      '<iframe src="javascript:alert(1)"></iframe>',
      '<iframe src="https://trusted.example/frame" title="raw frame" onload="alert(1)"></iframe>',
      '',
      '<video src="data:video/mp4;base64,AAAA" poster="javascript:alert(1)"></video>',
      '<video src="//evil.example/clip.mp4"></video>',
      '<video src="https://trusted.example/clip.mp4" poster="//evil.example/poster.png"></video>',
      '<audio src="javascript:alert(1)"></audio>',
      '',
      '```iframe',
      '//evil.example/frame',
      '```',
      '',
      '```video',
      'data:video/mp4;base64,AAAA',
      '```',
      '',
      '<svg viewBox="0 0 10 10" onload="alert(1)">',
      '<script>alert(2)</script>',
      '<circle cx="5" cy="5" r="4" onclick="alert(3)"/>',
      '<use xlink:href="https://evil.example/sprite.svg#x"/>',
      '<a href="javascript:alert(4)"><text x="1" y="9">bad</text></a>',
      '</svg>',
      '',
      '::: {.cols #layout title=\'x" onmouseover="alert(5)\' onmouseover=alert(6) style="color:red" width=300}',
      'Injected div.',
      ':::',
      '',
      '(bad" onclick="alert(7))=',
      'Target line.',
      '',
      '{ref}`label" onmouseover="alert(8)" <https://evil.example>`',
      '',
      '{ref}`target <sec-overview" onmouseover="alert(9)>`',
      '',
      '```iframe',
      'https://trusted.example/embed',
      '```',
      '',
      '```youtube',
      'dQw4w9WgXcQ',
      '```',
      '',
      'https://vimeo.com/123456',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelectorAll('script, style, object, embed')).toHaveLength(0);
    expect(container.querySelectorAll('*')).not.toHaveLength(0);

    for (const element of Array.from(container.querySelectorAll('*'))) {
      const tag = element.tagName.toLowerCase();
      for (const attr of Array.from(element.attributes)) {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim();
        expect(name.startsWith('on')).toBe(false);
        expect(name).not.toContain('xlink');
        expect(name).not.toBe('style');
        expect(name).not.toBe('srcdoc');
        if (name === 'srcset') {
          expect(value).not.toMatch(/data:|javascript:|vbscript:/i);
        }
        if (['src', 'href', 'poster'].includes(name)) {
          expect(value).not.toMatch(/^(?:javascript|vbscript):/i);
          if (/^data:/i.test(value)) {
            const safeImage =
              tag === 'img' &&
              name === 'src' &&
              /^data:image\/(?:png|jpe?g|gif|webp);base64,/i.test(value);
            expect(safeImage).toBe(true);
          }
        }
      }
    }

    // Legitimate markdown, math, code and media still render.
    expect(container.querySelector('h1')?.textContent).toBe('Safe heading');
    expect(container.querySelector('strong')?.textContent).toBe('bold');
    expect(container.querySelector('li')?.textContent).toBe('list item');
    expect(
      container.querySelector('a[href="https://example.com/page"]'),
    ).not.toBeNull();
    expect(container.querySelector('.markdown-docs-math-inline')).not.toBeNull();
    expect(container.querySelector('math mfrac')).not.toBeNull();
    const codeBlocks = Array.from(container.querySelectorAll('pre code'));
    expect(
      codeBlocks.some(code => code.textContent?.includes('const keep = 1;')),
    ).toBe(true);

    const okImage = container.querySelector('img[alt="ok"]');
    expect(okImage?.getAttribute('src')).toBe('https://example.com/ok.png');
    expect(okImage?.getAttribute('loading')).toBe('lazy');
    expect(okImage?.getAttribute('decoding')).toBe('async');
    const relativeImage = container.querySelector('img[alt="ok2"]');
    expect(relativeImage?.getAttribute('src')).toBe('ok2.png');
    expect(relativeImage?.getAttribute('loading')).toBe('lazy');
    const dataImage = container.querySelector('img[alt="good data"]');
    expect(dataImage?.getAttribute('src')).toBe(
      'data:image/png;base64,iVBORw0KGgo=',
    );
    expect(container.querySelector('img[alt="bad data"]')).toBeNull();
    expect(container.querySelector('img[alt="bad svg"]')).toBeNull();
    const srcsetImage = container.querySelector('img[alt="bad srcset"]');
    expect(srcsetImage?.getAttribute('src')).toBe(
      'https://example.com/ok-srcset.png',
    );
    expect(srcsetImage?.getAttribute('srcset')).toBeNull();
    for (const image of Array.from(container.querySelectorAll('img'))) {
      const src = image.getAttribute('src') ?? '';
      expect(src).not.toMatch(/^(?:javascript|vbscript):/i);
      if (/^data:/i.test(src)) {
        expect(src).toMatch(/^data:image\/(?:png|jpe?g|gif|webp);base64,/i);
      }
    }

    const frames = Array.from(container.querySelectorAll('iframe'));
    expect(frames).toHaveLength(4);
    for (const frame of frames) {
      const src = frame.getAttribute('src') ?? '';
      expect(src).toMatch(/^https:\/\//);
      expect(src).not.toContain('\\');
      expect(frame.getAttribute('loading')).toBe('lazy');
    }
    const rawFrame = frames.find(
      frame => frame.getAttribute('title') === 'raw frame',
    );
    expect(rawFrame?.getAttribute('sandbox')).toBe('');
    const generatedFrame = frames.find(
      frame => frame.getAttribute('title') === 'Embedded content',
    );
    expect(generatedFrame?.getAttribute('sandbox')).toBeNull();
    expect(
      frames.find(frame => frame.getAttribute('title') === 'YouTube video')
        ?.getAttribute('src'),
    ).toBe('https://www.youtube.com/embed/dQw4w9WgXcQ');
    expect(
      frames.find(frame => frame.getAttribute('title') === 'Vimeo video')
        ?.getAttribute('src'),
    ).toBe('https://player.vimeo.com/video/123456');

    const videos = Array.from(container.querySelectorAll('video'));
    expect(videos).toHaveLength(1);
    expect(videos[0].getAttribute('src')).toBe(
      'https://trusted.example/clip.mp4',
    );
    expect(videos[0].getAttribute('poster')).toBeNull();
    expect(container.querySelectorAll('audio')).toHaveLength(0);

    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.querySelector('script')).toBeNull();
    expect(svg?.querySelector('a')?.getAttribute('href')).toBeNull();

    const injected = container.querySelector('div.cols#layout');
    expect(injected?.getAttribute('width')).toBe('300');
    expect(injected?.querySelector('p')?.textContent).toBe('Injected div.');

    const xrefs = Array.from(
      container.querySelectorAll('a.markdown-docs-xref'),
    );
    expect(xrefs).toHaveLength(2);
    expect(container.textContent).toContain('Target line.');
  });

  it('rejects SVG data-URI images and keeps safe inline SVG', () => {
    const benignSvg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
    ).toString('base64');
    const maliciousSvg = Buffer.from([
      '<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>',
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" onload="alert(1)">',
      '<script>alert(2)</script>',
      '<a xlink:href="javascript:alert(3)"><circle cx="5" cy="5" r="4"/></a>',
      '<foreignObject><object data="https://evil.example/x"></object></foreignObject>',
      '<use xlink:href="&xxe;"/>',
      '</svg>',
    ].join('')).toString('base64');
    const content = [
      `![Benign SVG](data:image/svg+xml;base64,${benignSvg})`,
      '',
      `<img src="data:image/svg+xml;base64,${maliciousSvg}" alt="Malicious SVG">`,
      '',
      '```svg',
      '<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect(container.querySelectorAll('script, object, foreignObject')).toHaveLength(
      0,
    );
    expect(container.innerHTML).not.toContain('data:image/svg+xml');
    expect(container.innerHTML).not.toContain('javascript:');
    for (const element of Array.from(container.querySelectorAll('*'))) {
      for (const attr of Array.from(element.attributes)) {
        expect(attr.name.toLowerCase().startsWith('on')).toBe(false);
        expect(attr.name.toLowerCase()).not.toContain('xlink');
      }
    }
    expect(container.querySelector('.markdown-docs-svg svg circle')).not.toBeNull();
  });

  it('sandboxes a raw HTML iframe that spoofs the embed frame class', () => {
    const content = [
      '<iframe class="markdown-docs-embed-frame" src="https://evil.example/frame" title="spoofed" sandbox="allow-scripts allow-same-origin"></iframe>',
      '',
      '```iframe',
      'https://trusted.example/embed',
      '```',
    ].join('\n');

    const { container } = render(<MarkdownBody content={content} />);

    const frames = Array.from(container.querySelectorAll('iframe'));
    expect(frames).toHaveLength(2);
    const raw = frames.find(frame => frame.getAttribute('title') === 'spoofed');
    expect(raw?.getAttribute('src')).toBe('https://evil.example/frame');
    expect(raw?.getAttribute('sandbox')).toBe('');
    const generated = frames.find(
      frame => frame.getAttribute('title') === 'Embedded content',
    );
    expect(generated?.getAttribute('src')).toBe(
      'https://trusted.example/embed',
    );
    expect(generated?.getAttribute('sandbox')).toBeNull();
  });
});
