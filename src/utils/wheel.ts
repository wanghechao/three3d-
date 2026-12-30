/**
 * 3D 场景容器上的滚轮守卫（在捕获阶段调用）。
 *
 * 普通滚轮事件不再传给 OrbitControls，交给页面滚动 / 章节翻页器处理；
 * 按住 Ctrl / ⌘ 时才放行，交由 OrbitControls 缩放模型。
 */
export function handleSceneWheel(event: WheelEvent): void {
  if (event.ctrlKey || event.metaKey) return
  event.stopPropagation()
}
