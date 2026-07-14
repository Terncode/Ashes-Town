import { Component, ElementRef, Input, OnDestroy, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { DebugArray } from '../../../../common/utilClasses';

@Component({
	selector: 'admin-reports-perf-graph',
	templateUrl: 'admin-reports-perf-graph.pug',
	standalone: false,
	changeDetection: ChangeDetectionStrategy.Eager,
})
export class AdminReportsPerfGraph implements OnInit, OnDestroy {
	@ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
	@Input() debugArray?: DebugArray;
	@Input() name?: string;
	private ctx?: CanvasRenderingContext2D | null;
	private frame?: number;
	constructor() {	}
	ngOnDestroy(): void {
		if (this.frame) {
			cancelAnimationFrame(this.frame);
		}
	}
	ngOnInit() {
		this.ctx = this.canvas.getContext('2d')!;
		this.draw();
	}
	draw = () => {
		if (!this.debugArray || !this.ctx) return;

		const height = this.canvas.height;
		const width = this.canvas.width;
		const ctx = this.ctx;
		ctx.clearRect(0, 0, width, height);
		ctx.fillStyle = '#0000003f';
		ctx.fillRect(0, 0, width, height);
		ctx.strokeStyle = '#000000';
		ctx.strokeRect(0, 0, width, height);

		const textSize = 10;
		ctx.font = `${textSize}px Arial`;
		ctx.fillStyle = '#ffffff';
		ctx.fillText(this.name || '', 5, height - textSize + 5);

		ctx.fillStyle = '#ffffff';
		ctx.fillText(this.debugArray.index(this.debugArray.length - 1).toFixed(4), 5, height - ((textSize + 1) * 2) + 5);


		ctx.strokeStyle = '#ffffff';
		const max = this.debugArray.max;
		for (let i = 1; i < this.debugArray.length; i++) {
			const preX = Math.round(((i - 1) || 0) / this.debugArray.length * width);
			const x =    Math.round(i / this.debugArray.length * width);
			const y =    height - Math.round((this.debugArray.index(i) / max || 0) * height);
			const preY = height - Math.round((this.debugArray.index(i - 1) / max || 0) * height);
			ctx.beginPath();
			ctx.moveTo(preX, preY);
			ctx.lineTo(x, y);
			ctx.stroke();
		}

		this.frame = requestAnimationFrame(this.draw);
	};


	get canvas() {
		return this.canvasRef.nativeElement;
	}
}
