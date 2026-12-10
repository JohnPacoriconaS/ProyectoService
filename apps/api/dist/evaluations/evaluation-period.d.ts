export type EvaluationFrequencyUnit = 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';
export interface EvaluationPeriod {
    start: Date;
    end: Date;
}
export declare function getEvaluationPeriod(now: Date, frequencyInterval: number, unit: EvaluationFrequencyUnit): EvaluationPeriod;
