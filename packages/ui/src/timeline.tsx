"use client";

// ui-sdk の Timeline に、縦の時系列としての見た目を付けたもの。
// 部品そのものには見た目がない(ui-sdk の仕様)ので、点と線の配置はここで決める。
import {
  Timeline as BaseTimeline,
  TimelineConnector as BaseConnector,
  TimelineDescription as BaseDescription,
  TimelineItem as BaseItem,
  TimelineMarker as BaseMarker,
  TimelineTime as BaseTime,
  TimelineTitle as BaseTitle,
} from "@ui-sdk/react/timeline";
import type { ComponentProps } from "react";

type ClassName<S> = string | ((state: S) => string | undefined) | undefined;

/** 基本のクラスに呼び出し側の className を足す。className は文字列でも、状態を受け取る関数でもよい。 */
function cx<S>(base: string, extra: ClassName<S>): string | ((state: S) => string) {
  if (typeof extra === "function") return (state) => [base, extra(state)].filter(Boolean).join(" ");
  return extra ? `${base} ${extra}` : base;
}

export function Timeline({ className, ...props }: ComponentProps<typeof BaseTimeline>) {
  return <BaseTimeline className={cx("flex flex-col", className)} {...props} />;
}

/**
 * 1 件。左の列に四角い印と線、右の列に内容。線は絶対配置で次の件の印の手前まで伸ばし、最後の件では隠す。
 * サーバーで描画した段階では `:last-child`、ハイドレーション後は `data-last` で隠れる。
 */
export function TimelineItem({ className, ...props }: ComponentProps<typeof BaseItem>) {
  return (
    <BaseItem
      className={cx("group relative grid grid-cols-[1rem_1fr] gap-x-3 pb-6 last:pb-0 rounded-(--ui-radius) outline-offset-4 focus-visible:outline-2 focus-visible:outline-foreground", className)}
      {...props}
    />
  );
}

export function TimelineMarker({ className, ...props }: ComponentProps<typeof BaseMarker>) {
  return (
    <BaseMarker
      className={cx("relative z-10 col-start-1 row-start-1 mt-1.5 size-2.5 justify-self-center rounded-(--ui-radius) border-2 border-muted-foreground bg-background group-first:border-foreground group-first:bg-foreground group-data-current:border-foreground group-data-current:bg-foreground", className)}
      {...props}
    />
  );
}

export function TimelineConnector({ className, ...props }: ComponentProps<typeof BaseConnector>) {
  return (
    <BaseConnector
      className={cx("absolute top-4 -bottom-1 left-[calc(0.5rem-0.5px)] w-px bg-border group-last:hidden group-data-last:hidden", className)}
      {...props}
    />
  );
}

export function TimelineTitle({ className, ...props }: ComponentProps<typeof BaseTitle>) {
  return (
    <BaseTitle
      className={cx("col-start-2 row-start-2 mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

export function TimelineTime({ className, ...props }: ComponentProps<typeof BaseTime>) {
  return <BaseTime className={cx("col-start-2 row-start-1 flex flex-wrap items-center gap-2 font-medium", className)} {...props} />;
}

export function TimelineDescription({ className, ...props }: ComponentProps<typeof BaseDescription>) {
  return (
    <BaseDescription
      className={cx("col-start-2 row-start-3 mt-1 text-sm break-words", className)}
      {...props}
    />
  );
}
