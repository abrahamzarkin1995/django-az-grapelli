import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  namespace: '/sip',
  cors: {
    origin: true,
    credentials: true,
  },
})
export class WebSocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(WebSocketGateway.name);
  private activeCalls = new Map<string, any>();

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    
    // Clean up any active calls for this client
    for (const [callId, callData] of this.activeCalls.entries()) {
      if (callData.clientId === client.id) {
        this.activeCalls.delete(callId);
        // Notify other participants if needed
      }
    }
  }

  @SubscribeMessage('sip-register')
  handleSipRegister(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    this.logger.log(`SIP Register: ${client.id}`, data);
    
    // Mock SIP registration success
    client.emit('sip-registered', {
      success: true,
      expires: 3600,
    });
  }

  @SubscribeMessage('sip-invite')
  handleSipInvite(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    this.logger.log(`SIP Invite: ${client.id}`, data);
    
    const callId = data.callId;
    this.activeCalls.set(callId, {
      clientId: client.id,
      destination: data.destination,
      sdp: data.sdp,
      status: 'ringing',
    });

    // Mock call progress
    setTimeout(() => {
      client.emit('sip-progress', { callId, status: 'trying' });
    }, 100);

    setTimeout(() => {
      client.emit('sip-progress', { callId, status: 'ringing' });
    }, 500);

    // Mock answer after 2 seconds
    setTimeout(() => {
      const mockSdp = this.generateMockSdp();
      client.emit('sip-answered', { 
        callId, 
        sdp: mockSdp,
        status: 'connected' 
      });
      
      if (this.activeCalls.has(callId)) {
        this.activeCalls.get(callId).status = 'connected';
      }
    }, 2000);
  }

  @SubscribeMessage('sip-bye')
  handleSipBye(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    this.logger.log(`SIP Bye: ${client.id}`, data);
    
    const callId = data.callId;
    this.activeCalls.delete(callId);
    
    client.emit('sip-bye-ok', { callId });
  }

  @SubscribeMessage('webrtc-offer')
  handleWebRtcOffer(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    this.logger.log(`WebRTC Offer: ${client.id}`);
    
    // In real implementation, this would forward the offer
    // to the SIP gateway or other WebRTC peer
    
    // Mock answer
    setTimeout(() => {
      const mockAnswer = this.generateMockSdp('answer');
      client.emit('webrtc-answer', {
        callId: data.callId,
        sdp: mockAnswer,
      });
    }, 500);
  }

  @SubscribeMessage('webrtc-ice-candidate')
  handleIceCandidate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    this.logger.log(`ICE Candidate: ${client.id}`);
    
    // Forward ICE candidate to peer
    // In real implementation, this would be handled by the media server
  }

  @SubscribeMessage('call-quality')
  handleCallQuality(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: any,
  ) {
    this.logger.log(`Call Quality Report: ${client.id}`, {
      callId: data.callId,
      mos: data.mos,
      packetLoss: data.packetLoss,
      jitter: data.jitter,
      rtt: data.rtt,
    });

    // Store quality metrics for analytics
    if (this.activeCalls.has(data.callId)) {
      this.activeCalls.get(data.callId).qualityMetrics = data;
    }
  }

  private generateMockSdp(type: 'offer' | 'answer' = 'answer'): string {
    return `v=0\r\n` +
           `o=- ${Date.now()} ${Date.now()} IN IP4 0.0.0.0\r\n` +
           `s=-\r\n` +
           `t=0 0\r\n` +
           `m=audio 9 RTP/SAVPF 111\r\n` +
           `c=IN IP4 0.0.0.0\r\n` +
           `a=rtcp:9 IN IP4 0.0.0.0\r\n` +
           `a=ice-ufrag:mock\r\n` +
           `a=ice-pwd:mockpassword\r\n` +
           `a=fingerprint:sha-256 AA:BB:CC:DD:EE:FF\r\n` +
           `a=setup:active\r\n` +
           `a=mid:audio\r\n` +
           `a=sendrecv\r\n` +
           `a=rtcp-mux\r\n` +
           `a=rtpmap:111 opus/48000/2\r\n` +
           `a=fmtp:111 minptime=10;useinbandfec=1\r\n`;
  }
}
