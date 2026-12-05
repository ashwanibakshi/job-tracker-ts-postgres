export interface Repository<T extends { id: number }, CreateDTO> {
  findById(id: number): Promise<T | null>;
  create(data: CreateDTO): Promise<T>;
}
