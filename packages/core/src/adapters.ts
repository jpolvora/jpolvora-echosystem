export interface AdapterDescriptor {
  readonly id: string;
  readonly kind: string;
}

export interface MemoryAdapter {
  readonly descriptor: AdapterDescriptor;
  record(entry: string): Promise<void>;
  query(hint: string): Promise<readonly string[]>;
}

export interface RunnerAdapter {
  readonly descriptor: AdapterDescriptor;
  dispatch(job: string): Promise<string>;
  status(runId: string): Promise<string>;
  cancel(runId: string): Promise<boolean>;
}
