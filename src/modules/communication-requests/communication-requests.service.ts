import { Injectable, HttpStatus, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CommunicationRequest, RequestStatus } from './entities/communication-request.entity';
import { CreateCommunicationRequestDto } from './dto/create-communication-request.dto';
import { UpdateCommunicationRequestDto } from './dto/update-communication-request.dto';
import { formatResponse } from 'src/common/utils/format-response';
import { Messages } from 'src/common/constants/messages.enum';

@Injectable()
export class CommunicationRequestService {
  constructor(
    @InjectRepository(CommunicationRequest)
    private readonly communicationRequestRepository: Repository<CommunicationRequest>,
  ) { }

  async findById(id: number): Promise<CommunicationRequest> {
    const row = await this.communicationRequestRepository.findOneBy({ id });
    if (!row) throw new NotFoundException(Messages.COMM_REQUEST_NOT_FOUND);
    return row;
  }

  async create(createDto: CreateCommunicationRequestDto): Promise<{ statusCode: number; message: string; data: CommunicationRequest }> {
    const created = this.communicationRequestRepository.create(createDto);
    const saved = await this.communicationRequestRepository.save(created);
    return formatResponse(HttpStatus.CREATED, Messages.COMM_REQUEST_CREATED, saved);
  }

  async findAll(): Promise<{ statusCode: number; message: string; data: CommunicationRequest[] }> {
    const rows = await this.communicationRequestRepository.find();
    return formatResponse(HttpStatus.OK, Messages.COMM_REQUESTS_RETRIEVED, rows);
  }

  async findOne(id: number): Promise<{ statusCode: number; message: string; data: CommunicationRequest }> {
    const row = await this.communicationRequestRepository.findOneBy({ id });
    if (!row) {
      throw new NotFoundException(`${Messages.COMM_REQUEST_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.COMM_REQUEST_RETRIEVED, row);
  }

  async update(id: number, dto: UpdateCommunicationRequestDto): Promise<{ statusCode: number; message: string; data: CommunicationRequest }> {
    const existing = await this.communicationRequestRepository.findOneBy({ id });
    if (!existing) {
      throw new NotFoundException(`${Messages.COMM_REQUEST_NOT_FOUND} id: ${id}`);
    }
    const updatedCommunicationRequest = await this.communicationRequestRepository.save({
      ...existing,
      ...dto,
    });

    return formatResponse(HttpStatus.OK, Messages.COMM_REQUEST_UPDATED, updatedCommunicationRequest);
  }

  async remove(id: number): Promise<{ statusCode: number; message: string }> {
    const result = await this.communicationRequestRepository.delete(id);
    if (!result.affected) {
      throw new NotFoundException(`${Messages.COMM_REQUEST_NOT_FOUND} id: ${id}`);
    }
    return formatResponse(HttpStatus.OK, Messages.COMM_REQUEST_DELETED, null);
  }

  async getTotalRequests(): Promise<number> {
    return await this.communicationRequestRepository.count();
  }

  async getPendingRequests(): Promise<number> {
    return await this.communicationRequestRepository.count({
      where: { status: RequestStatus.PENDING },
    });
  }

  async getInProgressRequests(): Promise<number> {
    return await this.communicationRequestRepository.count({
      where: { status: RequestStatus.IN_PROGRESS },
    });
  }
  async getCompletedRequests(): Promise<number> {
    return await this.communicationRequestRepository.count({
      where: { status: RequestStatus.COMPLETED },
    });
  }
}
