import * as React from "react";

export interface DonutSegment {
    value: number;
    color: string;
}

export interface DonutChartProps {
    segments: DonutSegment[];
    total: number;
    size?: number;
    strokeWidth?: number;
    centerLabel?: string;
}

/**
 * Lightweight SVG donut chart. Segments are drawn clockwise starting at 12 o'clock.
 */
export const DonutChart: React.FC<DonutChartProps> = ({
    segments,
    total,
    size = 150,
    strokeWidth = 14,
    centerLabel = "records",
}) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const center = size / 2;

    let offset = 0;
    const circles = segments
        .filter((s) => s.value > 0)
        .map((segment, i) => {
            const fraction = total > 0 ? segment.value / total : 0;
            const length = fraction * circumference;
            const circle = (
                <circle
                    key={i}
                    cx={center}
                    cy={center}
                    r={radius}
                    fill="none"
                    stroke={segment.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={`${length} ${circumference - length}`}
                    strokeDashoffset={-offset}
                    transform={`rotate(-90 ${center} ${center})`}
                />
            );
            offset += length;
            return circle;
        });

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${total} ${centerLabel}`}>
            {circles}
            <text
                x={center}
                y={center - 2}
                textAnchor="middle"
                dominantBaseline="auto"
                style={{ fontSize: size * 0.21, fontWeight: 700, fill: "#1a1a1a", fontFamily: "inherit" }}
            >
                {total}
            </text>
            <text
                x={center}
                y={center + size * 0.12}
                textAnchor="middle"
                style={{ fontSize: size * 0.085, fill: "#767676", fontFamily: "inherit" }}
            >
                {centerLabel}
            </text>
        </svg>
    );
};
