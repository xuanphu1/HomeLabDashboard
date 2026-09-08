import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Grid2 } from '@mui/material';
import React from 'react';

import { HttpControlWidget } from '../../base-items/widgets/HttpControlWidget';
import { DashboardItem } from '../../../../types';

type Props = {
    item: DashboardItem;
    editMode: boolean;
    isOverlay?: boolean;
    onDelete?: () => void;
    onEdit?: () => void;
    onDuplicate?: () => void;
};

export const SortableHttpControlWidget: React.FC<Props> = ({ item, editMode, isOverlay = false, onDelete, onEdit, onDuplicate }) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });

    // Assuming we don't wrap it in WidgetContainer here because HttpControlWidget already wraps itself with WidgetContainer
    // Wait, let's look at PowerMonitorWidget...
    // In my HttpControlWidget.tsx I wrapped the whole thing in <WidgetContainer> and passed `item`.
    // Wait, SortablePowerMonitorWidget uses <WidgetContainer editMode={editMode} id={id} ...> INSIDE the Sortable...
    // Let me check my HttpControlWidget.tsx. I passed `<WidgetContainer item={item}>`. But wait, WidgetContainer doesn't accept `item`. It accepts `editMode, id, onDelete...`. 
    // Let me update my HttpControlWidget to not use WidgetContainer, or just pass the props down.
    return (
        <Grid2
            size={{ xs: 12, sm: 6, md: 6, lg: 4, xl: 4 }}
            ref={!isOverlay ? setNodeRef : undefined}
            {...(!isOverlay ? attributes : {})}
            {...(!isOverlay ? listeners : {})}
            sx={{
                transition,
                transform: transform ? CSS.Translate.toString(transform) : undefined,
                opacity: isOverlay ? .6 : 1,
                visibility: isDragging ? 'hidden' : 'visible'
            }}
        >
            <HttpControlWidget item={item} editMode={editMode} onDelete={onDelete} onEdit={onEdit} onDuplicate={onDuplicate} />
        </Grid2>
    );
};
