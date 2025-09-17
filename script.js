class ImageGenerator {
    constructor() {
        this.templateImage = null;
        this.selectedRegions = []; // 改为数组存储多个区域
        this.regionMaterials = new Map(); // 存储每个区域对应的素材
        this.isSelecting = false;
        this.startPoint = null;
        this.canvas = null;
        this.ctx = null;
        this.scale = 1;
        this.regionIdCounter = 0; // 区域ID计数器
        this.currentSelection = null; // 当前正在选择的区域

        this.init();
    }

    init() {
        this.setupElements();
        this.setupEventListeners();
        this.updateSteps();
    }

    setupElements() {
        // 获取DOM元素
        this.templateUpload = document.getElementById('template-upload');
        this.templateInput = document.getElementById('template-input');
        this.canvas = document.getElementById('main-canvas');
        this.ctx = this.canvas.getContext('2d');
        this.canvasPlaceholder = document.getElementById('canvas-placeholder');
        this.selectionOverlay = document.getElementById('selection-overlay');
        this.selectionBox = document.getElementById('selection-box');
        this.generateBtn = document.getElementById('generate-btn');
        this.downloadBtn = document.getElementById('download-btn');
        this.selectTool = document.getElementById('select-tool');
        this.clearAllSelections = document.getElementById('clear-all-selections');
        this.regionsList = document.getElementById('regions-list');
        this.regionsContainer = document.getElementById('regions-container');
    }

    setupEventListeners() {
        // 模板上传
        this.templateUpload.addEventListener('click', () => this.templateInput.click());
        this.templateUpload.addEventListener('dragover', this.handleDragOver.bind(this));
        this.templateUpload.addEventListener('drop', this.handleTemplateDrop.bind(this));
        this.templateInput.addEventListener('change', this.handleTemplateUpload.bind(this));

        // 画布选择
        this.canvas.addEventListener('mousedown', this.startSelection.bind(this));
        this.canvas.addEventListener('mousemove', this.updateSelection.bind(this));
        this.canvas.addEventListener('mouseup', this.endSelection.bind(this));

        // 工具按钮
        this.clearAllSelections.addEventListener('click', this.clearAllRegions.bind(this));

        // 生成和下载
        this.generateBtn.addEventListener('click', this.generateImage.bind(this));
        this.downloadBtn.addEventListener('click', this.downloadImage.bind(this));
    }

    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('dragover');
    }

    handleTemplateDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.loadTemplateImage(files[0]);
        }
    }

    handleTemplateUpload(e) {
        const file = e.target.files[0];
        if (file) {
            this.loadTemplateImage(file);
        }
    }

    loadTemplateImage(file) {
        if (!file.type.startsWith('image/')) {
            alert('请选择图片文件');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.templateImage = img;
                this.displayTemplateImage();
                this.updateSteps();
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }



    displayTemplateImage() {
        // 隐藏占位符，显示画布
        this.canvasPlaceholder.style.display = 'none';
        this.canvas.style.display = 'block';
        this.selectionOverlay.style.display = 'block';

        // 获取容器的实际宽度
        const containerWidth = this.canvas.parentElement.clientWidth;
        const { width: imageWidth, height: imageHeight } = this.templateImage;

        // 计算画布尺寸 - 宽度与容器保持一致，高度按比例自适应
        const width = containerWidth;
        const ratio = width / imageWidth;
        const height = imageHeight * ratio;
        this.scale = ratio;

        // 设置画布尺寸
        this.canvas.width = width;
        this.canvas.height = height;
        this.selectionOverlay.style.width = width + 'px';
        this.selectionOverlay.style.height = height + 'px';

        // 绘制图片
        this.ctx.drawImage(this.templateImage, 0, 0, width, height);
    }



    startSelection(e) {
        if (!this.templateImage) return;

        this.isSelecting = true;
        const rect = this.canvas.getBoundingClientRect();
        this.startPoint = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };

        this.selectionBox.style.display = 'block';
        this.canvas.style.cursor = 'crosshair';
    }

    updateSelection(e) {
        if (!this.isSelecting || !this.startPoint) return;

        const rect = this.canvas.getBoundingClientRect();
        const currentPoint = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };

        const left = Math.min(this.startPoint.x, currentPoint.x);
        const top = Math.min(this.startPoint.y, currentPoint.y);
        const width = Math.abs(currentPoint.x - this.startPoint.x);
        const height = Math.abs(currentPoint.y - this.startPoint.y);

        this.selectionBox.style.left = left + 'px';
        this.selectionBox.style.top = top + 'px';
        this.selectionBox.style.width = width + 'px';
        this.selectionBox.style.height = height + 'px';
    }

    endSelection(e) {
        if (!this.isSelecting) return;

        this.isSelecting = false;
        this.canvas.style.cursor = 'default';

        const rect = this.canvas.getBoundingClientRect();
        const currentPoint = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };

        const left = Math.min(this.startPoint.x, currentPoint.x);
        const top = Math.min(this.startPoint.y, currentPoint.y);
        const width = Math.abs(currentPoint.x - this.startPoint.x);
        const height = Math.abs(currentPoint.y - this.startPoint.y);

        // 只有当选择区域足够大时才保存
        if (width > 10 && height > 10) {
            this.addRegion(left, top, width, height);
        }

        // 隐藏临时选择框
        this.selectionBox.style.display = 'none';
    }



    addRegion(displayX, displayY, displayWidth, displayHeight) {
        console.log('添加区域:', displayX, displayY, displayWidth, displayHeight);
        const regionId = ++this.regionIdCounter;
        const region = {
            id: regionId,
            x: displayX / this.scale,
            y: displayY / this.scale,
            width: displayWidth / this.scale,
            height: displayHeight / this.scale,
            displayX: displayX,
            displayY: displayY,
            displayWidth: displayWidth,
            displayHeight: displayHeight,
            name: `区域 ${regionId}`
        };

        this.selectedRegions.push(region);
        console.log('当前区域数量:', this.selectedRegions.length);
        this.renderRegions();
        this.updateRegionsList();
        this.updateSteps();
    }

    removeRegion(regionId) {
        this.selectedRegions = this.selectedRegions.filter(region => region.id !== regionId);
        this.regionMaterials.delete(regionId);
        this.renderRegions();
        this.updateRegionsList();
        this.updateSteps();
    }

    clearAllRegions() {
        this.selectedRegions = [];
        this.regionMaterials.clear();
        this.renderRegions();
        this.updateRegionsList();
        this.updateSteps();
    }

    renderRegions() {
        // 清除现有的选择框
        const existingBoxes = this.selectionOverlay.querySelectorAll('.region-box');
        existingBoxes.forEach(box => box.remove());

        // 为每个区域创建选择框
        this.selectedRegions.forEach(region => {
            const regionBox = document.createElement('div');
            regionBox.className = 'region-box';

            // 检查是否有素材
            const material = this.regionMaterials.get(region.id);
            const hasMaterial = material && material.image;

            regionBox.style.cssText = `
                position: absolute;
                left: ${region.displayX}px;
                top: ${region.displayY}px;
                width: ${region.displayWidth}px;
                height: ${region.displayHeight}px;
                border: 1px dashed ${hasMaterial ? '#28a745' : '#dc3545'};
                background: ${hasMaterial ? 'transparent' : 'rgba(220, 53, 69, 0.05)'};
                pointer-events: auto;
                border-radius: 4px;
                overflow: visible;
                cursor: move;
            `;

            // 存储区域ID用于拖拽
            regionBox.dataset.regionId = region.id;

            // 如果有素材，显示素材图片
            if (hasMaterial) {
                const materialImg = document.createElement('img');
                materialImg.src = material.image.src;
                materialImg.style.cssText = `
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                    opacity: 0.8;
                    pointer-events: none;
                `;
                regionBox.appendChild(materialImg);
            }

            // 添加拖拽手柄
            this.addResizeHandles(regionBox);

            // 添加区域标签
            const label = document.createElement('div');
            label.textContent = region.name;
            label.style.cssText = `
                position: absolute;
                top: -25px;
                left: 0;
                background: ${hasMaterial ? '#28a745' : '#667eea'};
                color: white;
                padding: 2px 8px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: 500;
                white-space: nowrap;
                pointer-events: none;
            `;
            regionBox.appendChild(label);

            // 添加移动事件监听器
            this.addRegionDragListeners(regionBox);

            this.selectionOverlay.appendChild(regionBox);
        });
    }

    addResizeHandles(regionBox) {
        // 创建8个调整手柄：4个角 + 4条边
        const handles = [
            { name: 'nw', cursor: 'nw-resize', position: { top: '-4px', left: '-4px' } },
            { name: 'n', cursor: 'n-resize', position: { top: '-4px', left: '50%', transform: 'translateX(-50%)' } },
            { name: 'ne', cursor: 'ne-resize', position: { top: '-4px', right: '-4px' } },
            { name: 'e', cursor: 'e-resize', position: { top: '50%', right: '-4px', transform: 'translateY(-50%)' } },
            { name: 'se', cursor: 'se-resize', position: { bottom: '-4px', right: '-4px' } },
            { name: 's', cursor: 's-resize', position: { bottom: '-4px', left: '50%', transform: 'translateX(-50%)' } },
            { name: 'sw', cursor: 'sw-resize', position: { bottom: '-4px', left: '-4px' } },
            { name: 'w', cursor: 'w-resize', position: { top: '50%', left: '-4px', transform: 'translateY(-50%)' } }
        ];

        handles.forEach(handle => {
            const handleElement = document.createElement('div');
            handleElement.className = `resize-handle resize-${handle.name}`;
            handleElement.dataset.direction = handle.name;

            let positionStyle = `
                position: absolute;
                width: 8px;
                height: 8px;
                background: #007bff;
                border: 1px solid white;
                border-radius: 50%;
                cursor: ${handle.cursor};
                z-index: 10;
            `;

            // 添加位置样式
            Object.entries(handle.position).forEach(([key, value]) => {
                positionStyle += `${key}: ${value};`;
            });

            handleElement.style.cssText = positionStyle;

            // 添加调整大小事件监听器
            this.addResizeListeners(handleElement, regionBox);

            regionBox.appendChild(handleElement);
        });
    }

    addRegionDragListeners(regionBox) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;

        const onMouseDown = (e) => {
            // 只有点击区域本身（不是手柄）才触发移动
            if (e.target.classList.contains('resize-handle')) {
                return;
            }

            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = parseInt(regionBox.style.left);
            startTop = parseInt(regionBox.style.top);

            regionBox.style.zIndex = '1000';
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
            e.preventDefault();
        };

        const onMouseMove = (e) => {
            if (!isDragging) return;

            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            const newLeft = startLeft + deltaX;
            const newTop = startTop + deltaY;

            // 限制在画布范围内
            const maxLeft = this.canvas.width - parseInt(regionBox.style.width);
            const maxTop = this.canvas.height - parseInt(regionBox.style.height);

            const constrainedLeft = Math.max(0, Math.min(newLeft, maxLeft));
            const constrainedTop = Math.max(0, Math.min(newTop, maxTop));

            regionBox.style.left = constrainedLeft + 'px';
            regionBox.style.top = constrainedTop + 'px';
        };

        const onMouseUp = () => {
            if (isDragging) {
                isDragging = false;
                regionBox.style.zIndex = '';

                // 更新区域数据
                const regionId = regionBox.dataset.regionId;
                const region = this.selectedRegions.find(r => r.id === regionId);
                if (region) {
                    region.displayX = parseInt(regionBox.style.left);
                    region.displayY = parseInt(regionBox.style.top);

                    // 更新实际坐标（考虑缩放）
                    region.x = region.displayX / this.scale;
                    region.y = region.displayY / this.scale;
                }

                this.updateRegionsList();
            }

            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };

        regionBox.addEventListener('mousedown', onMouseDown);
    }

    addResizeListeners(handleElement, regionBox) {
        let isResizing = false;
        let startX, startY, startWidth, startHeight, startLeft, startTop;
        const direction = handleElement.dataset.direction;

        const onMouseDown = (e) => {
            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startWidth = parseInt(regionBox.style.width);
            startHeight = parseInt(regionBox.style.height);
            startLeft = parseInt(regionBox.style.left);
            startTop = parseInt(regionBox.style.top);

            regionBox.style.zIndex = '1000';
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
            e.preventDefault();
            e.stopPropagation();
        };

        const onMouseMove = (e) => {
            if (!isResizing) return;

            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;

            let newWidth = startWidth;
            let newHeight = startHeight;
            let newLeft = startLeft;
            let newTop = startTop;

            // 根据拖拽方向调整尺寸和位置
            switch (direction) {
                case 'nw':
                    newWidth = startWidth - deltaX;
                    newHeight = startHeight - deltaY;
                    newLeft = startLeft + deltaX;
                    newTop = startTop + deltaY;
                    break;
                case 'n':
                    newHeight = startHeight - deltaY;
                    newTop = startTop + deltaY;
                    break;
                case 'ne':
                    newWidth = startWidth + deltaX;
                    newHeight = startHeight - deltaY;
                    newTop = startTop + deltaY;
                    break;
                case 'e':
                    newWidth = startWidth + deltaX;
                    break;
                case 'se':
                    newWidth = startWidth + deltaX;
                    newHeight = startHeight + deltaY;
                    break;
                case 's':
                    newHeight = startHeight + deltaY;
                    break;
                case 'sw':
                    newWidth = startWidth - deltaX;
                    newHeight = startHeight + deltaY;
                    newLeft = startLeft + deltaX;
                    break;
                case 'w':
                    newWidth = startWidth - deltaX;
                    newLeft = startLeft + deltaX;
                    break;
            }

            // 限制最小尺寸
            const minSize = 20;
            newWidth = Math.max(minSize, newWidth);
            newHeight = Math.max(minSize, newHeight);

            // 限制在画布范围内
            newLeft = Math.max(0, Math.min(newLeft, this.canvas.width - newWidth));
            newTop = Math.max(0, Math.min(newTop, this.canvas.height - newHeight));

            // 如果位置改变了，需要重新计算尺寸
            if (newLeft !== startLeft || newTop !== startTop) {
                if (direction.includes('w')) {
                    newWidth = startWidth + (startLeft - newLeft);
                }
                if (direction.includes('n')) {
                    newHeight = startHeight + (startTop - newTop);
                }
            }

            // 应用新的尺寸和位置
            regionBox.style.width = newWidth + 'px';
            regionBox.style.height = newHeight + 'px';
            regionBox.style.left = newLeft + 'px';
            regionBox.style.top = newTop + 'px';
        };

        const onMouseUp = () => {
            if (isResizing) {
                isResizing = false;
                regionBox.style.zIndex = '';

                // 更新区域数据
                const regionId = regionBox.dataset.regionId;
                const region = this.selectedRegions.find(r => r.id === regionId);
                if (region) {
                    region.displayX = parseInt(regionBox.style.left);
                    region.displayY = parseInt(regionBox.style.top);
                    region.displayWidth = parseInt(regionBox.style.width);
                    region.displayHeight = parseInt(regionBox.style.height);

                    // 更新实际坐标和尺寸（考虑缩放）
                    region.x = region.displayX / this.scale;
                    region.y = region.displayY / this.scale;
                    region.width = region.displayWidth / this.scale;
                    region.height = region.displayHeight / this.scale;
                }

                this.updateRegionsList();
            }

            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };

        handleElement.addEventListener('mousedown', onMouseDown);
    }

    updateRegionsList() {
        if (this.selectedRegions.length === 0) {
            this.regionsList.style.display = 'none';
            return;
        }

        this.regionsList.style.display = 'block';
        this.regionsContainer.innerHTML = '';

        this.selectedRegions.forEach(region => {
            const regionItem = document.createElement('div');
            regionItem.className = 'region-item';

            const material = this.regionMaterials.get(region.id);
            const hasImage = material && material.image;

            regionItem.innerHTML = `
                <div class="region-header">
                    <div class="region-info">
                        <div class="region-name">${region.name}</div>
                        <div class="region-coords">(${Math.round(region.x)}, ${Math.round(region.y)}) ${Math.round(region.width)}×${Math.round(region.height)}</div>
                    </div>
                    <div class="region-actions">
                        <button class="region-btn delete" onclick="imageGenerator.removeRegion(${region.id})" title="删除区域">
                            <svg viewBox="0 0 24 24">
                                <path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z" />
                            </svg>
                        </button>
                    </div>
                </div>
                <div class="region-material">
                    <div class="material-upload-area" data-region-id="${region.id}">
                        ${hasImage ? `
                            <div class="material-preview">
                                <img src="${material.image.src}" alt="素材预览">
                                <button class="remove-material-btn" onclick="imageGenerator.removeMaterial(${region.id})" title="移除素材">×</button>
                            </div>
                        ` : `
                            <div class="upload-placeholder">
                                <svg viewBox="0 0 24 24">
                                    <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
                                </svg>
                                <span>点击或拖拽上传素材</span>
                                <input type="file" accept="image/*" onchange="imageGenerator.handleMaterialUpload(event, ${region.id})">
                            </div>
                        `}
                    </div>
                </div>
            `;

            this.regionsContainer.appendChild(regionItem);

            // 为上传区域添加拖拽事件
            if (!hasImage) {
                const uploadArea = regionItem.querySelector('.material-upload-area');
                this.setupMaterialDragDrop(uploadArea, region.id);
            }
        });
    }

    setupMaterialDragDrop(uploadArea, regionId) {
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('drag-over');
        });

        uploadArea.addEventListener('dragleave', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');

            const files = e.dataTransfer.files;
            console.log('拖拽上传文件，区域ID:', regionId, '文件数量:', files.length);
            if (files.length > 0 && files[0].type.startsWith('image/')) {
                console.log('拖拽文件有效:', files[0].name);
                this.loadMaterialImage(files[0], regionId);
            } else {
                console.log('拖拽文件无效或不是图片');
            }
        });

        uploadArea.addEventListener('click', () => {
            const input = uploadArea.querySelector('input[type="file"]');
            if (input) input.click();
        });
    }

    handleMaterialUpload(event, regionId) {
        console.log('处理素材上传，区域ID:', regionId);
        const file = event.target.files[0];
        if (file && file.type.startsWith('image/')) {
            console.log('文件有效，开始加载:', file.name);
            this.loadMaterialImage(file, regionId);
        } else {
            console.log('文件无效或未选择');
        }
    }

    loadMaterialImage(file, regionId) {
        console.log('加载素材图片:', file.name, '区域ID:', regionId);
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                console.log('图片加载成功，保存到区域:', regionId);
                this.regionMaterials.set(regionId, {
                    image: img,
                    file: file
                });
                this.updateRegionsList(); // 更新区域列表显示
                this.renderRegions(); // 更新区域显示，显示素材
                this.updateSteps();
            };
            img.onerror = () => {
                console.error('图片加载失败');
            };
            img.src = e.target.result;
        };
        reader.onerror = () => {
            console.error('文件读取失败');
        };
        reader.readAsDataURL(file);
    }

    removeMaterial(regionId) {
        this.regionMaterials.delete(regionId);
        this.updateRegionsList(); // 更新区域列表显示
        this.renderRegions(); // 更新区域显示，移除素材预览
        this.updateSteps();
    }

    generateImage() {
        if (!this.templateImage || this.selectedRegions.length === 0) {
            alert('请先上传模板图片并选择至少一个区域');
            return;
        }

        // 检查是否所有区域都有素材
        const regionsWithoutMaterial = this.selectedRegions.filter(region =>
            !this.regionMaterials.has(region.id) || !this.regionMaterials.get(region.id).image
        );

        if (regionsWithoutMaterial.length > 0) {
            const regionNames = regionsWithoutMaterial.map(r => r.name).join('、');
            alert(`以下区域还没有上传素材：${regionNames}`);
            return;
        }

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        canvas.width = this.templateImage.naturalWidth;
        canvas.height = this.templateImage.naturalHeight;

        // 绘制模板图片
        ctx.drawImage(this.templateImage, 0, 0);

        // 为每个区域绘制对应的素材图片
        this.selectedRegions.forEach(region => {
            const material = this.regionMaterials.get(region.id);
            if (material && material.image) {
                // 计算图片在区域内的适配尺寸和位置（保持宽高比）
                const img = material.image;
                const regionAspect = region.width / region.height;
                const imgAspect = img.naturalWidth / img.naturalHeight;

                let drawWidth, drawHeight, drawX, drawY;

                if (imgAspect > regionAspect) {
                    // 图片更宽，以区域宽度为准
                    drawWidth = region.width;
                    drawHeight = region.width / imgAspect;
                    drawX = region.x;
                    drawY = region.y + (region.height - drawHeight) / 2;
                } else {
                    // 图片更高，以区域高度为准
                    drawHeight = region.height;
                    drawWidth = region.height * imgAspect;
                    drawX = region.x + (region.width - drawWidth) / 2;
                    drawY = region.y;
                }

                ctx.drawImage(
                    img,
                    drawX,
                    drawY,
                    drawWidth,
                    drawHeight
                );
            }
        });

        // 转换为blob并显示预览弹窗
        canvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            this.showPreviewModal(url);
            // 保存blob用于下载
            this.currentImageBlob = blob;
            // 不再需要显示侧边栏的下载区域，格式选择已移到弹窗中
        }, 'image/png');
    }

    performImageGeneration() {
        // 创建新的画布用于生成最终图片
        const resultCanvas = document.createElement('canvas');
        const resultCtx = resultCanvas.getContext('2d');

        // 设置画布尺寸为原始模板图片尺寸
        resultCanvas.width = this.templateImage.width;
        resultCanvas.height = this.templateImage.height;

        // 绘制模板图片
        resultCtx.drawImage(this.templateImage, 0, 0);

        // 在选定区域绘制素材图片
        resultCtx.drawImage(
            this.materialImage,
            this.selectedArea.x,
            this.selectedArea.y,
            this.selectedArea.width,
            this.selectedArea.height
        );

        // 更新主画布显示
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.drawImage(resultCanvas, 0, 0, this.canvas.width, this.canvas.height);

        // 保存结果
        this.resultCanvas = resultCanvas;

        // 恢复按钮状态并显示下载按钮
        this.generateBtn.innerHTML = `
            <svg viewBox="0 0 24 24">
                <path d="M9,20.42L2.79,14.21L5.62,11.38L9,14.77L18.88,4.88L21.71,7.71L9,20.42Z" />
            </svg>
            生成完成
        `;
        this.generateBtn.classList.add('success');
        this.generateBtn.disabled = false;
        this.downloadBtn.style.display = 'block';

        this.updateSteps();
    }

    downloadImage() {
        if (!this.resultCanvas) {
            alert('请先生成图片');
            return;
        }

        // 创建下载链接
        const link = document.createElement('a');
        link.download = `generated-image-${Date.now()}.png`;
        link.href = this.resultCanvas.toDataURL('image/png');

        // 触发下载
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    updateSteps() {
        const stepTitles = document.querySelectorAll('.step-title');
        const sections = {
            'selection-section': document.getElementById('selection-section'),
            'result-section': document.getElementById('result-section')
        };

        // 重置所有步骤状态
        stepTitles.forEach(stepTitle => {
            stepTitle.classList.remove('active', 'completed');
        });

        // 初始化时隐藏所有区域
        Object.values(sections).forEach(section => {
            if (section) section.style.display = 'none';
        });

        // 步骤1：上传模板 - 始终激活
        stepTitles[0].classList.add('active');

        // 步骤2：选择区域
        if (this.templateImage) {
            stepTitles[0].classList.remove('active');
            stepTitles[0].classList.add('completed');
            stepTitles[1].classList.add('active');
            sections['selection-section'].style.display = 'block';
        }

        // 步骤3：预览下载
        const allRegionsHaveMaterials = this.selectedRegions.length > 0 &&
            this.selectedRegions.every(region =>
                this.regionMaterials.has(region.id) && this.regionMaterials.get(region.id).image
            );
        if (this.templateImage && this.selectedRegions.length > 0 && allRegionsHaveMaterials) {
            stepTitles[1].classList.remove('active');
            stepTitles[1].classList.add('completed');
            stepTitles[2].classList.add('active');
            sections['result-section'].style.display = 'block';
        } else {
            sections['result-section'].style.display = 'none';
        }

        // 如果已生成结果图片，标记最后一步为完成
        if (this.resultCanvas) {
            stepTitles[2].classList.remove('active');
            stepTitles[2].classList.add('completed');
        }
    }

    // 显示预览弹窗
    showPreviewModal(imageUrl) {
        const modal = document.getElementById('preview-modal');
        const previewImage = document.getElementById('preview-image');

        if (!modal || !previewImage) {
            console.error('找不到预览弹窗元素');
            return;
        }

        previewImage.src = imageUrl;
        modal.style.display = 'flex';

        // 添加ESC键关闭功能
        this.escKeyHandler = (e) => {
            if (e.key === 'Escape') {
                this.closePreviewModal();
            }
        };
        document.addEventListener('keydown', this.escKeyHandler);
    }

    // 关闭预览弹窗
    closePreviewModal() {
        const modal = document.getElementById('preview-modal');
        const previewImage = document.getElementById('preview-image');

        modal.style.display = 'none';

        // 清理图片URL
        if (previewImage.src) {
            URL.revokeObjectURL(previewImage.src);
            previewImage.src = '';
        }

        // 移除ESC键监听
        if (this.escKeyHandler) {
            document.removeEventListener('keydown', this.escKeyHandler);
            this.escKeyHandler = null;
        }
    }

    // 下载图片
    downloadImage() {
        if (!this.currentImageBlob) {
            alert('请先生成图片');
            return;
        }

        // 获取选择的格式 - 优先使用弹窗中的选择器
        const modalFormatSelect = document.getElementById('modal-format-select');
        const sidebarFormatSelect = document.getElementById('format-select');
        const selectedFormat = modalFormatSelect ? modalFormatSelect.value :
            (sidebarFormatSelect ? sidebarFormatSelect.value : 'png');

        this.downloadImageWithFormat(selectedFormat);
    }

    // 根据格式下载图片
    downloadImageWithFormat(format) {
        const timestamp = Date.now();
        let filename, mimeType, dataUrl;

        // 创建临时画布来重新生成图片
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        canvas.width = this.templateImage.naturalWidth;
        canvas.height = this.templateImage.naturalHeight;

        // 绘制模板图片
        ctx.drawImage(this.templateImage, 0, 0);

        // 为每个区域绘制对应的素材图片
        this.selectedRegions.forEach(region => {
            const material = this.regionMaterials.get(region.id);
            if (material && material.image) {
                ctx.drawImage(
                    material.image,
                    region.x,
                    region.y,
                    region.width,
                    region.height
                );
            }
        });

        switch (format) {
            case 'png':
                filename = `generated-image-${timestamp}.png`;
                mimeType = 'image/png';
                dataUrl = canvas.toDataURL('image/png');
                break;

            case 'jpg':
                filename = `generated-image-${timestamp}.jpg`;
                mimeType = 'image/jpeg';
                dataUrl = canvas.toDataURL('image/jpeg', 0.9);
                break;

            case 'svg':
                filename = `generated-image-${timestamp}.svg`;
                this.downloadAsSVG(canvas, filename);
                this.closePreviewModal();
                return;

            case 'psd':
                filename = `generated-image-${timestamp}.psd`;
                this.downloadAsPSD(canvas, filename);
                this.closePreviewModal();
                return;

            case 'ai':
                filename = `generated-image-${timestamp}.ai`;
                this.downloadAsAI(canvas, filename);
                this.closePreviewModal();
                return;

            default:
                filename = `generated-image-${timestamp}.png`;
                mimeType = 'image/png';
                dataUrl = canvas.toDataURL('image/png');
        }

        // 下载标准格式 (PNG/JPG)
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        // 下载后关闭弹窗
        this.closePreviewModal();
    }

    // 下载为SVG格式
    downloadAsSVG(canvas, filename) {
        const svgContent = this.generateSVGContent(canvas);
        const blob = new Blob([svgContent], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // 生成SVG内容
    generateSVGContent(canvas) {
        const width = canvas.width;
        const height = canvas.height;
        const dataUrl = canvas.toDataURL('image/png');

        return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" 
     width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <image x="0" y="0" width="${width}" height="${height}" xlink:href="${dataUrl}"/>
</svg>`;
    }

    // 下载为PSD格式 (模拟)
    downloadAsPSD(canvas, filename) {
        // 由于浏览器无法直接生成真正的PSD文件，我们创建一个包含图层信息的JSON文件
        const psdData = this.generatePSDData(canvas);
        const blob = new Blob([JSON.stringify(psdData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename.replace('.psd', '.json'); // 改为JSON格式
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // 同时下载PNG版本作为参考
        const pngDataUrl = canvas.toDataURL('image/png');
        const pngA = document.createElement('a');
        pngA.href = pngDataUrl;
        pngA.download = filename.replace('.psd', '.png');
        document.body.appendChild(pngA);
        pngA.click();
        document.body.removeChild(pngA);

        alert('PSD格式已导出为JSON图层数据文件和PNG参考图片，可导入到Photoshop中重建图层结构。');
    }

    // 生成PSD数据结构
    generatePSDData(canvas) {
        const layers = [];

        // 背景图层
        layers.push({
            name: 'Background',
            type: 'image',
            x: 0,
            y: 0,
            width: canvas.width,
            height: canvas.height,
            image: this.templateImage.src,
            blendMode: 'normal',
            opacity: 100
        });

        // 素材图层
        this.selectedRegions.forEach((region, index) => {
            const material = this.regionMaterials.get(region.id);
            if (material && material.image) {
                layers.push({
                    name: `Material_${index + 1}`,
                    type: 'image',
                    x: region.x,
                    y: region.y,
                    width: region.width,
                    height: region.height,
                    image: material.image.src,
                    blendMode: 'normal',
                    opacity: 100
                });
            }
        });

        return {
            version: '1.0',
            format: 'PSD_JSON',
            canvas: {
                width: canvas.width,
                height: canvas.height
            },
            layers: layers,
            metadata: {
                created: new Date().toISOString(),
                generator: 'Image Generator Tool'
            }
        };
    }

    // 下载为AI格式 (模拟)
    downloadAsAI(canvas, filename) {
        // 生成AI兼容的SVG文件
        const aiSvgContent = this.generateAISVGContent(canvas);
        const blob = new Blob([aiSvgContent], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename.replace('.ai', '.svg'); // 改为SVG格式
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        alert('AI格式已导出为Adobe Illustrator兼容的SVG文件，可在AI中打开编辑。');
    }

    // 生成AI兼容的SVG内容
    generateAISVGContent(canvas) {
        const width = canvas.width;
        const height = canvas.height;

        let svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" 
     width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"
     version="1.1" id="Layer_1">
    <defs>
        <style type="text/css">
            .st0{fill:none;stroke:#000000;stroke-miterlimit:10;}
        </style>
    </defs>`;

        // 添加背景图片
        const bgDataUrl = this.getImageDataUrl(this.templateImage);
        svgContent += `
    <image x="0" y="0" width="${width}" height="${height}" xlink:href="${bgDataUrl}" id="background"/>`;

        // 添加素材图层
        this.selectedRegions.forEach((region, index) => {
            const material = this.regionMaterials.get(region.id);
            if (material && material.image) {
                const materialDataUrl = this.getImageDataUrl(material.image);
                svgContent += `
    <image x="${region.x}" y="${region.y}" width="${region.width}" height="${region.height}" 
           xlink:href="${materialDataUrl}" id="material_${index + 1}"/>`;
            }
        });

        svgContent += `
</svg>`;

        return svgContent;
    }

    // 获取图片的DataURL
    getImageDataUrl(img) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        ctx.drawImage(img, 0, 0);
        return canvas.toDataURL('image/png');
    }
}

// 全局变量
let imageGenerator;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    imageGenerator = new ImageGenerator();
});

// 防止页面拖拽文件时的默认行为
document.addEventListener('dragover', (e) => {
    e.preventDefault();
});

document.addEventListener('drop', (e) => {
    e.preventDefault();
});