import type { ChatAnalyticsResult, StorySlideDescriptor } from '../../types/wrapped';
import { renderSlidePart1 } from './SlidesPart1';
import { renderSlidePart2 } from './SlidesPart2';
import { renderSlidePart3 } from './SlidesPart3';

export function SlideRenderer({
  slide,
  data,
  slideNumber,
  totalSlides,
  exportMode = false,
}: {
  slide: StorySlideDescriptor;
  data: ChatAnalyticsResult;
  slideNumber?: number;
  totalSlides?: number;
  exportMode?: boolean;
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        userSelect: 'none',
      }}
    >
      {renderSlidePart1({ slide, data, slideNumber, totalSlides, exportMode }) ??
        renderSlidePart2({ slide, data, slideNumber, totalSlides, exportMode }) ??
        renderSlidePart3({ slide, data, slideNumber, totalSlides, exportMode })}
    </div>
  );
}
