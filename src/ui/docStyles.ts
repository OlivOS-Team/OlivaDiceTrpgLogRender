/**
 * 导出 .doc（MHTML）时使用的内联样式。
 * 玩家颜色等动态信息已通过内联 style 写在预览 DOM 中。
 */
export const DOC_STYLES = `
body {
  font-family: "Helvetica Neue", Helvetica, Arial, "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 14px;
  line-height: 1.7;
  color: #1f2933;
}
.log-preview { word-wrap: break-word; word-break: normal; }
.log-row { margin: 2px 0; }
.log-time { color: silver; }
.log-content { margin-left: 2px; }
.log-name { font-weight: 600; }
.log-text { white-space: pre-wrap; }
.suitableImage {
  max-height: 300px;
  max-width: 80%;
  overflow: hidden;
  position: relative;
  z-index: 0;
}
.noDoc { display: none; }
`
