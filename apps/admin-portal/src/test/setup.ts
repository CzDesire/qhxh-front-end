import '@testing-library/jest-dom/vitest';

/**
 * jsdom 没有 DOMMatrix，而 @qhxh/ui 的 PdfViewer 顶层 import 了 react-pdf →
 * pdfjs-dist，它在模块初始化时就会读 DOMMatrix。这里给个最小桩，避免无关用例
 * 因为一个未被渲染的组件而整文件失败。
 */
if (typeof globalThis.DOMMatrix === 'undefined') {
  class DOMMatrixStub {
    a = 1;
    b = 0;
    c = 0;
    d = 1;
    e = 0;
    f = 0;

    multiplySelf() {
      return this;
    }

    translateSelf() {
      return this;
    }

    scaleSelf() {
      return this;
    }

    invertSelf() {
      return this;
    }
  }

  (globalThis as unknown as { DOMMatrix: unknown }).DOMMatrix = DOMMatrixStub;
}
