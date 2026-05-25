import torch
import torch.nn.functional as F
import numpy as np

class SignalGradCAM:
    def __init__(self, model, target_layer):
        self.model = model
        self.target_layer = target_layer
        self.gradients = None
        self.activations = None

        # Injecting espionage hooks into the neural pathways
        self.target_layer.register_forward_hook(self.save_activation)
        self.target_layer.register_full_backward_hook(self.save_gradient)

    def save_activation(self, module, input, output):
        self.activations = output.detach()

    def save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0].detach()

    def generate_heatmap(self, input_tensor, target_class):
        self.model.eval()
        self.model.zero_grad()

        # 1. Forward Pass: Let the AI "think"
        output = self.model(input_tensor)

        # 2. Target the specific classification neuron
        target_score = output[0, target_class]

        # 3. Backward Pass: Reverse-engineer the thought process
        target_score.backward()

        # 4. Calculate the heatmap weights using Global Average Pooling
        # Average the gradients across the temporal dimension
        weights = torch.mean(self.gradients, dim=2, keepdim=True)

        # 5. Multiply the activations by the weights to see what lit up
        cam = torch.sum(weights * self.activations, dim=1, keepdim=True)

        # 6. ReLU: We only care about features that *positively* influenced the decision
        cam = F.relu(cam)

        # 7. Upsample the heatmap back to the original 128 timesteps
        cam = F.interpolate(cam, size=input_tensor.shape[2], mode='linear', align_corners=False)

        # 8. Normalize between 0 and 1 so we can paint it on the screen
        cam = cam.squeeze().cpu().numpy()
        cam = cam - np.min(cam)
        cam_max = np.max(cam)
        if cam_max != 0:
            cam = cam / cam_max
            
        return cam