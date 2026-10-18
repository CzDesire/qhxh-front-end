import { useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import { Button, Stack, Text } from '@qhxh/ui';
import { ChevronLeft, ChevronRight, Maximize, Minimize, ZoomIn, ZoomOut } from 'lucide-react';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

interface PPTViewerProps {
  url: string;
}

export function PPTViewer({ url }: PPTViewerProps) {
  const [numPages, setNumPages] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const onDocumentLoadSuccess = ({ numPages: total }: { numPages: number }) => {
    setNumPages(total);
    setPageNumber(1);
  };

  const goPrev = () => setPageNumber((p) => Math.max(1, p - 1));
  const goNext = () => setPageNumber((p) => Math.min(numPages || 1, p + 1));

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      }
      if (e.key === 'Escape' && document.fullscreenElement) {
        document.exitFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numPages, pageNumber]);

  return (
    <div
      ref={containerRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--color-background-surface)',
      }}
    >
      <Stack
        direction="horizontal"
        gap={3}
        vAlign="center"
        justify="between"
        padding={3}
        style={{ borderBottom: '1px solid var(--color-border)' }}
      >
        <Text type="body">
          第 {pageNumber} / {numPages || '-'} 页
        </Text>
        <Stack direction="horizontal" gap={2}>
          <Button
            label="缩小"
            icon={<ZoomOut size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => setScale((s) => Math.max(0.6, s - 0.2))}
          />
          <Button
            label="放大"
            icon={<ZoomIn size={16} />}
            variant="secondary"
            size="sm"
            isIconOnly
            onClick={() => setScale((s) => Math.min(2.5, s + 0.2))}
          />
          <Button
            label={isFullscreen ? '退出全屏' : '全屏'}
            icon={isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
            variant="secondary"
            size="sm"
            onClick={toggleFullscreen}
          />
        </Stack>
      </Stack>

      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'auto',
          padding: 'var(--spacing-6)',
          background: 'var(--color-gray-100)',
        }}
      >
        <Document file={url} onLoadSuccess={onDocumentLoadSuccess} loading={<Text>加载中…</Text>}>
          <Page pageNumber={pageNumber} scale={scale} />
        </Document>
      </div>

      <Stack
        direction="horizontal"
        gap={3}
        vAlign="center"
        justify="center"
        padding={3}
        style={{ borderTop: '1px solid var(--color-border)' }}
      >
        <Button
          label="上一页"
          icon={<ChevronLeft size={16} />}
          variant="secondary"
          size="sm"
          isDisabled={pageNumber <= 1}
          onClick={goPrev}
        />
        <Button
          label="下一页"
          endContent={<ChevronRight size={16} />}
          variant="secondary"
          size="sm"
          isDisabled={pageNumber >= numPages}
          onClick={goNext}
        />
      </Stack>
    </div>
  );
}
