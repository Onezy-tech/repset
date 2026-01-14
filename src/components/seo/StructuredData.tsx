/**
 * Structured Data Component
 * Renders JSON-LD structured data in the page
 */

import Script from 'next/script';

interface StructuredDataProps {
    data: { __html: string };
}

export function StructuredData({ data }: StructuredDataProps) {
    return (
        <Script
            id="structured-data"
            type="application/ld+json"
            dangerouslySetInnerHTML={data}
            strategy="beforeInteractive"
        />
    );
}

/**
 * Multiple Structured Data Component
 * Renders multiple JSON-LD structured data blocks
 */
interface MultipleStructuredDataProps {
    dataList: Array<{ __html: string }>;
}

export function MultipleStructuredData({ dataList }: MultipleStructuredDataProps) {
    return (
        <>
            {dataList.map((data, index) => (
                <Script
                    key={`structured-data-${index}`}
                    id={`structured-data-${index}`}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={data}
                    strategy="beforeInteractive"
                />
            ))}
        </>
    );
}
