import { useEffect } from 'react';

export function useBeforeUnload(
    shouldWarn: boolean,
    message: string = 'You have unsaved changes. Are you sure you want to leave?'
) {
    useEffect(() => {
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            if (shouldWarn) {
                event.preventDefault();
                event.returnValue = message;
                return message;
            }
            return undefined;
        };

        if (shouldWarn) {
            window.addEventListener('beforeunload', handleBeforeUnload);
        }

        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [shouldWarn, message]);
}
