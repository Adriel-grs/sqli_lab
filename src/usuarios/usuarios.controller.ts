import { Controller, Get, Query } from '@nestjs/common';
import { UsuariosService } from './usuarios.service';

@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get('busca')
  async buscar(@Query('nome') nome: string) {
    return this.usuariosService.buscarPorNomeVulneravel(nome ?? '');
  }
}