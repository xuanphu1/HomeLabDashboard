import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Grid2 } from '@mui/material';
import React from 'react';

import { WebViewWidget } from '../../base-items/widgets/WebViewWidget';
import { WidgetContainer } from '../../base-items/widgets/WidgetContainer';
import { DashboardItem } from '../../../../types';

type Props = {
    item: DashboardItem;
    editMode: boolean;
    isOverlay?: boolean;
    onDelete?: () => void;
    onEdit?: () => void;
    onDuplicate?: () => void;
};

export const SortableWebViewWidget: React.FC<Props> = ({ 
    item, 
    editMode, 
    isOverlay = false, 
    onDelete, 
    onEdit, 
    onDuplicate 
}) => {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
    const widgetHeight = (Number(item.config?.height) || 300) + 70;

    return (
        <Grid2
            size={{ xs: 12, sm: 12, md: 6, lg: 6, xl: 6 }}
            ref={!isOverlay ? setNodeRef : undefined}
            {...(!isOverlay ? attributes : {})}
            {...(!isOverlay ? listeners : {})}
            sx={{
                transition,
                transform: transform ? CSS.Translate.toString(transform) : undefined,
                opacity: isOverlay ? 0.6 : 1,
                visibility: isDragging ? 'hidden' : 'visible'
            }}
        >
            <WidgetContainer 
                editMode={editMode} 
                id={item.id} 
                onDelete={onDelete} 
                onEdit={onEdit} 
                onDuplicate={onDuplicate}
                customHeight={`${widgetHeight}px`}
            >
                <WebViewWidget 
                    config={item.config} 
                    label={item.label} 
                    editMode={editMode} 
                />
            </WidgetContainer>
        </Grid2>
    );
};
