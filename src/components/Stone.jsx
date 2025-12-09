import React from 'react';

const Stone = ({ type }) => {
    if (type === 0) return null;

    const isBlack = type === 1;

    const stoneStyle = {
        width: '90%',
        height: '90%',
        borderRadius: '50%',
        margin: '5%',
        boxShadow: '2px 2px 4px var(--stone-shadow)',
        background: isBlack
            ? 'radial-gradient(circle at 30% 30%, #666, #000)'
            : 'radial-gradient(circle at 30% 30%, #fff, #ddd)',
        transform: 'scale(1)',
        transition: 'transform 0.1s ease-out',
        cursor: 'default'
    };

    return <div style={stoneStyle} className="stone" />;
};

export default Stone;
